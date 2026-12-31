#!/bin/sh
set -e

# Write public runtime settings to the static config.js, then start the Web server.

# GA4 and Baidu IDs contain only letters, numbers, and hyphens. Remove other characters
# so quotes and similar values cannot break the JavaScript strings in config.js as a defense-in-depth measure.
sanitize_id() {
    printf '%s' "$1" | tr -cd 'A-Za-z0-9-'
}

GA4_ID=$(sanitize_id "${ANALYTICS_GA4_ID:-}")
BAIDU_ID=$(sanitize_id "${ANALYTICS_BAIDU_ID:-}")
OBJECT_STORAGE_SERVER_MANAGED=false
if [ -n "${OBJECT_STORAGE_ENDPOINT:-}" ] && [ -n "${OBJECT_STORAGE_REGION:-}" ] && [ -n "${OBJECT_STORAGE_BUCKET:-}" ] \
    && [ -n "${OBJECT_STORAGE_ACCESS_KEY_ID:-}" ] && [ -n "${OBJECT_STORAGE_SECRET_ACCESS_KEY:-}" ] \
    && [ -n "${OBJECT_STORAGE_PUBLIC_BASE_URL:-}" ]; then
    OBJECT_STORAGE_SERVER_MANAGED=true
fi

cat >> "${WEB_ROOT:-/app/web}/config.js" <<EOF
window.__RUNTIME_CONFIG__ = {
  ANALYTICS_GA4_ID: "${GA4_ID}",
  ANALYTICS_BAIDU_ID: "${BAIDU_ID}",
  OBJECT_STORAGE_SERVER_MANAGED: ${OBJECT_STORAGE_SERVER_MANAGED}
};
EOF

exec "$@"
