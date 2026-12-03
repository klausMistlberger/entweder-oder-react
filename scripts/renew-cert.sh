#!/bin/sh
# Renew the certificate if it expires within 30 days, then reload nginx
set -e
cd "$(dirname "$0")/.."
docker compose run --rm certbot
./scripts/nginx-reload.sh
