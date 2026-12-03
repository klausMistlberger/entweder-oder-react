# TODO

Work list for modernizing Decide for Me. Each item is one verified step; do them in order.
Items marked (owner) touch the remote or the server and need the owner's explicit yes first.

## Bug fixes and toolchain

- [ ] Create branch `modernize-app` and capture pre-migration baseline screenshots (390x844 and 1280x800, light and dark)
- [ ] Fix shared links (parsing and URL encoding), fair picks with "IDK" at exactly 5%, share fallback to clipboard, and option state (no mutation, focus after add/remove, theme without flash)
- [ ] Keep `.env`, `.git` and host `node_modules` out of the Docker build context (`.dockerignore`)
- [ ] Migrate from Create React App to Vite 8
- [ ] Upgrade to React 19 and `@theme-toggles/react` 5, drop `nanoid` and `web-vitals`
- [ ] Convert to strict TypeScript and add ESLint and Prettier 3
- [ ] Add accessible names and live regions
- [ ] Add a local Vitest suite and `npm run verify` (typecheck, lint, format check, tests, build)

## Offline PWA and Docker image

- [ ] Replace the hand-written service worker with Workbox and keep the app working offline as a mobile PWA (migrate visitors off the old worker)
- [ ] Pin the Docker image, run as non-root, set cache headers, build for linux/arm64 locally
- [ ] Rehearse the production switch and rollback locally (`--no-deps`, nginx reload)
- [ ] Update AGENTS.md and README for the new toolchain and deploy flow

## Review and deploy

- [ ] Run a full local review before publishing
- [ ] (owner) Publish the branch (PR or merge to main)
- [ ] (owner) Upload the new image to the server and tag the current one as rollback
- [ ] (owner) Switch production and pass the live checks (HTTP, certificate, offline on mobile), rolling back on any failure
- [ ] (owner) Check production visually and remove the uploaded tarball (keep the rollback image)

## Optional

- [ ] Run the tests in GitHub Actions on push and pull requests (free for this public repo on standard runners)
