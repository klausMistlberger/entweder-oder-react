# AGENTS.md

"Decide for me" (decideforme.net): a small React PWA (Create React App) that picks one of several options. Live at https://decideforme.net on a single AWS EC2 instance.

## Layout

- `src/` - React app (`App.jsx`, `components/`), service worker registration
- `public/` - static assets, `manifest.json`, `service-worker.js`
- `Dockerfile` - multi-stage: build on `node:lts`, serve `build/` with `serve` on `node:lts-alpine` (port 3000)
- `docker-compose.yaml` - `decideforme` (app), `proxy` (nginx), `certbot` (Let's Encrypt via Route 53 DNS)
- `nginx/config.conf` - TLS termination, HTTP to HTTPS redirect, security headers, proxy to `decideforme:3000`
- `scripts/renew-cert.sh` - renew certificate if due, then reload nginx (`scripts/nginx-reload.sh`)

## Commands

```sh
npm ci
npm start          # dev server on :3000
npm run build      # production build into build/
npm run format     # prettier on src/
```

There is no CI and there are no tests. Verify changes with `npm run build`.

Test nginx config changes locally before deploying (Docker via colima): run `nginx:stable` with `nginx/config.conf` mounted and a throwaway self-signed cert under `/etc/letsencrypt/live/decideforme.net/`, then `nginx -t` and probe with curl. Keep test files under `.omo/` (gitignored).

## Server

- App directory: `~/dfm` on the EC2 host (Ubuntu 24.04), with `.env` holding domains, cert mail and the Route 53 AWS keys (see `.env.example`). Never commit `.env`.
- Use Docker Compose v2 (`docker compose`). The app image is `dfm-decideforme`.
- The root disk is only 6.8 GB. Building the app image on the server fills it; build elsewhere or start with `docker compose up -d --no-build`. Check `df -h /` before apt or Docker work.
- Only nginx publishes ports (80, 443). Keep port 3000 internal (`expose`, not `ports`).
- Certificates live in the Docker volume `dfm_certbot_conf`. A host cron job runs `scripts/renew-cert.sh` daily at 03:17 UTC and logs to `~/dfm/renew-cert.log`. Never use `--force-renewal` (Let's Encrypt rate limits).

## Deploy

1. Change and test config locally, commit.
2. Copy changed files to `~/dfm` and keep a `.bak` of each replaced file until the change is verified.
3. `docker compose up -d --no-build` (or rebuild the image if app code changed and disk space allows).
4. Verify from outside: `https://decideforme.net` returns 200, certificate dates, HTTP redirects to HTTPS.

## Working agreements

- Prepare server configuration changes locally first and check in with the owner before each step that changes the server.
- Do not push without being asked.
