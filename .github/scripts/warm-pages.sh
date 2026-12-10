#!/usr/bin/env bash
# Warms a new website revision before shoppers reach it (UAE-G842): every market's server pages
# render once and fill the shared page cache, so the first shopper of each market and language is
# not the one waiting for a cold render (dev measured TTFB up to 18.9 s on a first checkout).
#
# Pages come from the site's own sitemaps (whatever markets and languages it serves): the root
# sitemap, then up to PER_SITEMAP pages of each market's sitemap. Failures are reported, never fatal.
#
# usage: warm-pages.sh https://<site> [per-sitemap=6] [parallel=4]
set -uo pipefail
BASE="${1:?site URL}"
PER_SITEMAP="${2:-6}"
PARALLEL="${3:-4}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

locs() { grep -o '<loc>[^<]*</loc>' | sed -e 's#<loc>##' -e 's#</loc>##'; }

curl -s --max-time 60 "$BASE/sitemap.xml" -o "$TMP/root.xml" || true
: > "$TMP/pages.txt"
echo "$BASE/" >> "$TMP/pages.txt"
if grep -q '<sitemapindex' "$TMP/root.xml" 2>/dev/null; then
  locs < "$TMP/root.xml" | while read -r child; do
    curl -s --max-time 60 "$child" | locs | head -n "$PER_SITEMAP" >> "$TMP/pages.txt"
  done
else
  locs < "$TMP/root.xml" 2>/dev/null | head -n "$PER_SITEMAP" >> "$TMP/pages.txt"
fi
# Markets the shared address serves under their own segment (/~KWT/...) have their own sitemaps.
HOST="${BASE#https://}"; HOST="${HOST#http://}"; HOST="${HOST%%/*}"
curl -s --max-time 60 -H "x-storefront-host: $HOST" "$BASE/storefront/markets"   | grep -o '"zoneCode":"[A-Za-z0-9_-]*"' | sed -e 's/"zoneCode":"//' -e 's/"$//' | sort -u   | while read -r code; do
      curl -s --max-time 60 "$BASE/~$code/sitemap.xml" | locs | head -n "$PER_SITEMAP" >> "$TMP/pages.txt"
    done
sort -u "$TMP/pages.txt" -o "$TMP/pages.txt"
echo "Warming $(wc -l < "$TMP/pages.txt") pages of $BASE"
xargs -P "$PARALLEL" -I{} curl -s -o /dev/null --max-time 90 -w '%{http_code} %{time_starttransfer}s {}\n' "{}" < "$TMP/pages.txt" \
  | tee "$TMP/result.txt"
SLOW=$(awk '$2+0 > 5 {n++} END {print n+0}' "$TMP/result.txt")
FAILED=$(awk '$1 !~ /^(200|30[1278])$/ {n++} END {print n+0}' "$TMP/result.txt")
echo "Warm-up done: ${FAILED} not OK, ${SLOW} slower than 5 s (first render)."
exit 0
