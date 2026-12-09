#!/usr/bin/env bash
# Health probes for an Azure Container App (UAE-G712).
#
# Without probes, Container Apps sends traffic to a new replica as soon as its port opens
# (before the app answers) and never restarts a hung one: while a revision or a new replica
# starts, shoppers get Envoy's 503 "upstream connect error or disconnect/reset before headers".
#
# Sets on the app's first container (idempotent: no new revision when they already match):
#   startup   GET <live path>   every 5 s, up to 2 minutes, before the other probes start
#   readiness GET <ready path>  every 10 s; out of rotation after 3 failures
#   liveness  GET <live path>   every 30 s; restarted after 3 failures
# The port is read from the app's ingress. The live path must answer from the process alone
# (no database or backend call), or an outage elsewhere would restart every replica.
#
# Usage: containerapp-probes.sh <app> <resource-group> <live-path> [ready-path]
set -euo pipefail

APP="$1"
RG="$2"
LIVE_PATH="$3"
READY_PATH="${4:-$3}"
API_VERSION="2024-03-01"
WAIT_SECONDS="${PROBES_WAIT_SECONDS:-600}"

# A PATCH returns while the app is still provisioning; the next workflow step then fails with
# ContainerAppOperationInProgress (seen on the 2026-12-10 Azure dev deploy). Wait until the app
# reports Succeeded; stop on Failed/Canceled or after WAIT_SECONDS.
wait_until_provisioned() {
  local waited=0 state
  while :; do
    state=$(az containerapp show --name "$APP" --resource-group "$RG"       --query properties.provisioningState -o tsv)
    case "$state" in
      Succeeded) return 0 ;;
      Failed|Canceled)
        echo "${APP} provisioning ended ${state}" >&2
        return 1 ;;
    esac
    if [ "$waited" -ge "$WAIT_SECONDS" ]; then
      echo "${APP} still ${state} after ${WAIT_SECONDS}s" >&2
      return 1
    fi
    sleep 10
    waited=$((waited + 10))
  done
}

# An earlier step may still be provisioning the app: a PATCH on top of it would be refused.
wait_until_provisioned
APP_ID=$(az containerapp show --name "$APP" --resource-group "$RG" --query id -o tsv)
PORT=$(az containerapp show --name "$APP" --resource-group "$RG" \
  --query properties.configuration.ingress.targetPort -o tsv)
if [ -z "$PORT" ] || [ "$PORT" = "None" ]; then
  echo "No ingress target port on ${APP}: probes not set" >&2
  exit 1
fi

PROBES=$(jq -n --argjson port "$PORT" --arg live "$LIVE_PATH" --arg ready "$READY_PATH" '[
  { type: "Startup",   httpGet: { path: $live,  port: $port, scheme: "HTTP" },
    initialDelaySeconds: 1, periodSeconds: 5,  timeoutSeconds: 3, failureThreshold: 24, successThreshold: 1 },
  { type: "Readiness", httpGet: { path: $ready, port: $port, scheme: "HTTP" },
    initialDelaySeconds: 0, periodSeconds: 10, timeoutSeconds: 5, failureThreshold: 3,  successThreshold: 1 },
  { type: "Liveness",  httpGet: { path: $live,  port: $port, scheme: "HTTP" },
    initialDelaySeconds: 0, periodSeconds: 30, timeoutSeconds: 5, failureThreshold: 3,  successThreshold: 1 }
]')

TEMPLATE=$(az rest --method get --uri "${APP_ID}?api-version=${API_VERSION}" --query properties.template -o json)
CURRENT=$(jq -c '[.containers[0].probes // [] | .[] | {type, path: .httpGet.path, port: .httpGet.port}] | sort_by(.type)' <<<"$TEMPLATE")
WANTED=$(jq -c '[.[] | {type, path: .httpGet.path, port: .httpGet.port}] | sort_by(.type)' <<<"$PROBES")
if [ "$CURRENT" = "$WANTED" ]; then
  echo "Probes on ${APP} already set (${LIVE_PATH} / ${READY_PATH} on port ${PORT})"
  exit 0
fi

BODY=$(jq -c --argjson probes "$PROBES" \
  '{ properties: { template: (del(.revisionSuffix) | .containers[0].probes = $probes) } }' <<<"$TEMPLATE")
az rest --method patch --uri "${APP_ID}?api-version=${API_VERSION}" \
  --headers "Content-Type=application/json" --body "$BODY" >/dev/null
wait_until_provisioned
echo "Probes set on ${APP}: startup/liveness ${LIVE_PATH}, readiness ${READY_PATH}, port ${PORT}"
