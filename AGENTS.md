# AGENTS.md

"Decide for me" (decideforme.net): a small React PWA (Vite, React 19, TypeScript strict) that picks one of several options. Live at https://decideforme.net on a single AWS EC2 instance.

## Layout

- `src/` - React app: `App.tsx`, `components/`, `lib/` (decision, share, option-history and app-update logic with their tests), `service-worker.ts`, `test/` (Vitest setup)
- `index.html` - Vite entry at the repo root
- `public/` - icons, `manifest.json`, `serve.json` (cache headers for the app container)
- `vite.config.ts` - Vite, Vitest and PWA (Workbox injectManifest) config
- `docker/serve/` - locked `serve` runtime (14.2.8) installed into the image
- `Dockerfile` - multi-stage: build with `npm run build` on `node:26.14.0-slim`, serve `dist/` with `serve` on `node:26.14.0-alpine` as the non-root `node` user (port 3000); base images pinned by digest
- `docker-compose.yaml` - `decideforme` (app), `proxy` (nginx), `certbot` (Let's Encrypt via Route 53 DNS)
- `nginx/config.conf` - TLS termination, HTTP to HTTPS redirect, security headers, proxy to `decideforme:3000`
- `scripts/renew-cert.sh` - renew certificate if due, then reload nginx (`scripts/nginx-reload.sh`)
- `.agents/skills/deploy/` - deploy skill: the Deploy steps below with gates, owner check-ins and lessons from past deploys

## Commands

Node 26.14.0 (`.nvmrc`) for development and the image. `engines` allows `^22.22.2 || ^24.15.0 || >=26.0.0`, the intersection of the devDependencies' own ranges.

```sh
npm ci
npm run dev           # dev server on :3000 (`npm start` is an alias)
npm run build         # production build into dist/
npm run preview       # serve dist/ on :3000
npm test              # Vitest, once (test:watch for watch mode)
npm run typecheck     # tsc for app, node config and service worker
npm run lint          # ESLint
npm run format        # prettier --write (format:check only checks)
npm run verify        # typecheck, lint, format:check, test, build
npm run build:docker  # image dfm-decideforme:modernize for linux/arm64 (needs Docker)
npm run tag           # tag HEAD as v<package.json version>; only after a deploy
```

There is no CI. Tests run locally with Vitest. Verify changes with `npm run verify`.

Supported browsers are Vite 8's default target (Chrome/Edge 111+, Firefox 114+, Safari/iOS 16.4+). The app must stay an offline-capable, installable PWA. The worker is `src/service-worker.ts` (Workbox): every navigation is answered from the precached `index.html` without a network request (a failed launch navigation makes an iOS home-screen app show an airplane-mode alert and a blank page, even with a cache fallback), new builds arrive through the worker update and show on the next load, there is no runtime HTML cache, and old caches are deleted on activate; when a new build takes over an open page, the app shows a "New version available" banner (Update reloads with the options kept in the share query; the close button hides it for the session), and it asks for a worker update whenever it returns to the foreground. Offline needs one online visit. After any change to the worker or the manifest, re-check in a real browser: offline after one visit (also on a shared link never visited before), installability, the update between two builds, and the migration from the old CRA worker.

Test nginx config changes locally before deploying (Docker via colima): run `nginx:stable` with `nginx/config.conf` mounted and a throwaway self-signed cert under `/etc/letsencrypt/live/decideforme.net/`, then `nginx -t` and probe with curl. Keep test files under `.omo/` (gitignored).

## Server

- App directory: `~/dfm` on the EC2 host (Ubuntu 24.04), with `.env` holding domains, cert mail and the Route 53 AWS keys (see `.env.example`). Never commit `.env`.
- Use Docker Compose v2 (`docker compose`). The app image is `dfm-decideforme`.
- The root disk is only 6.8 GB. Building the app image on the server fills it; build elsewhere or start with `docker compose up -d --no-build`. Check `df -h /` before apt or Docker work.
- Only nginx publishes ports (80, 443). Keep port 3000 internal (`expose`, not `ports`).
- Certificates live in the Docker volume `dfm_certbot_conf`. A host cron job runs `scripts/renew-cert.sh` daily at 03:17 UTC and logs to `~/dfm/renew-cert.log`. Never use `--force-renewal` (Let's Encrypt rate limits).

## Deploy

1. Change and test config locally, commit (app changes with a version bump, see Versioning).
2. App change: `npm run verify` and `npm run build:docker` locally, then `docker save dfm-decideforme:modernize | gzip > dfm.tar.gz` and `scp dfm.tar.gz` to the host home directory.
3. Config change (compose, nginx, scripts): copy the changed files to `~/dfm` and keep a `.bak` of each replaced file until the change is verified.
4. On the host in `~/dfm`, load and switch the app image. Compose recreates only `decideforme`, the proxy keeps running, and the reload is always needed because nginx resolves `decideforme` only at start or reload:

   ```sh
   docker tag dfm-decideforme:latest dfm-decideforme:rollback
   gunzip -c ~/dfm.tar.gz | docker load
   docker tag dfm-decideforme:modernize dfm-decideforme:latest
   docker compose up -d --no-build --no-deps decideforme
   ./scripts/nginx-reload.sh
   ```

   For a config-only change, run `docker compose up -d --no-build`, then `./scripts/nginx-reload.sh` after an nginx config change.

5. Verify from outside: `https://decideforme.net` returns 200, certificate dates, HTTP redirects to HTTPS, and the app loads offline on a phone after one visit.
6. Tag the deployed commit locally: `npm run tag`.

Rollback to the previous image:

```sh
docker tag dfm-decideforme:rollback dfm-decideforme:latest && docker compose up -d --no-build --no-deps decideforme && ./scripts/nginx-reload.sh
```

Never run `docker compose up` without `--no-build` on the host.

## Versioning

The app follows semantic versioning. `package.json` `version` is the single source; Vite injects it as `__APP_VERSION__` and the footer shows it.

- Every commit that changes the app (what ships in the image: `src/`, `public/`, `index.html`, build config, dependencies) bumps the version in that same commit: `npm version <patch|minor|major> --no-git-tag-version` (updates `package.json` and `package-lock.json`), then commit everything together. Commits that leave the app untouched (docs, AGENTS.md, skills, server config, scripts) keep the version.
- patch: app bug fixes and other app changes with no visible behavior change. minor: new features or visible UI changes. major: breaking changes for users, such as an incompatible share-link format or losing offline/installable support.
- Only deployments are tagged. Deploy from a clean working tree at the commit being deployed; after an app deploy is verified (step 5), run `npm run tag` (annotated tag `v<version>` on `HEAD`). Untagged versions in between are normal. Push tags together with the commits only when pushing is asked for: `git push --follow-tags`.
- The deployed footer version always matches its tag. Never move or reuse a tag.

## Working agreements

- Prepare server configuration changes locally first and check in with the owner before each step that changes the server.
- Do not push without being asked.
