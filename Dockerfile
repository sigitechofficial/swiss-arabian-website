# syntax=docker/dockerfile:1
# Production image for Azure Container Apps (Next.js storefront website).
# Do not bake .env / secrets into the image — inject NEXT_PUBLIC_* as build args.

FROM node:22-bookworm-slim AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# One image per brand, with no environment in it (deployment plan W4): it is
# built once and promoted unchanged from dev to staging to production.
# Environment settings (APP_ENV, API_BASE_URL, SEO_INDEXING_ENABLED,
# TRUSTED_EDGE_IDS, REDIS_*) are set on the container at runtime.
#
# The brand: its config and design system are compiled in. Required.
ARG NEXT_PUBLIC_STOREFRONT_BRAND_CODE
# The build's commit: version skew protection across replicas (next.config deploymentId).
ARG NEXT_DEPLOYMENT_ID

ENV NEXT_PUBLIC_STOREFRONT_BRAND_CODE=$NEXT_PUBLIC_STOREFRONT_BRAND_CODE \
    NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID \
    NEXT_TELEMETRY_DISABLED=1

# Fails the image when the brand is not named / known, or when a setting the
# website no longer reads is set (src/lib/brand/validate.ts).
RUN npm run check:brand && npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app

# The brand again at runtime: cache-handler.cjs is loaded by the server, not compiled, and keys
# every shared cache entry by it (web:<BRAND>:<RELEASE>:). Without it both brands' servers
# wrote under SWISS_ARABIAN and were kept apart only by their random build ids.
ARG NEXT_PUBLIC_STOREFRONT_BRAND_CODE
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1 \
    KEEP_ALIVE_TIMEOUT=3900000 \
    NEXT_PUBLIC_STOREFRONT_BRAND_CODE=$NEXT_PUBLIC_STOREFRONT_BRAND_CODE

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# The shared page cache handler (next.config cacheHandler), loaded at runtime.
COPY --from=builder --chown=nextjs:nodejs /app/cache-handler.cjs ./cache-handler.cjs
# Collapses the doubled Location of render-time redirects (Next.js NEXT-4749; server/location-guard.cjs).
COPY --from=builder --chown=nextjs:nodejs /app/server/location-guard.cjs ./location-guard.cjs
# Browsers ask for the newest page instead of showing the one of the last visit (server/page-cache-guard.cjs).
COPY --from=builder --chown=nextjs:nodejs /app/server/page-cache-guard.cjs ./page-cache-guard.cjs
# Keeps lines open longer than the ingress does (KEEP_ALIVE_TIMEOUT above: 65 minutes, Envoy 60) and stops without losing requests.
COPY --from=builder --chown=nextjs:nodejs /app/server/clean-stop.cjs ./clean-stop.cjs

USER nextjs

EXPOSE 3000

CMD ["node", "-r", "./location-guard.cjs", "-r", "./page-cache-guard.cjs", "-r", "./clean-stop.cjs", "server.js"]
