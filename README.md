# Your favorite decision maker

## Now in React and with many more options

### Development

Use Node 26.14.0 (`.nvmrc`).

```sh
npm ci
npm run dev           # dev server on :3000
npm test              # Vitest
npm run verify        # typecheck, lint, format check, tests, build
npm run build:docker  # image dfm-decideforme:modernize for linux/arm64
```

### Deploy

Add .env file to application directory on EC2 instance.

Make the scripts executable.

```sh
chmod +x ./scripts/nginx-reload.sh ./scripts/renew-cert.sh
```

Build the image locally (`npm run build:docker`), copy it to the host, load it and tag it `dfm-decideforme:latest` (`docker save`, `scp`, `docker load`, `docker tag`, see AGENTS.md; skip the rollback tag, there is no previous image). The host disk is too small to build the image. Then start the stack for the first time:

```sh
docker compose up -d --no-build
```

Updates and rollback are described in AGENTS.md.

Renew the certificate (only renews within 30 days of expiry) and reload nginx:

```sh
./scripts/renew-cert.sh
```

Schedule it daily via `crontab -e`:

```
17 3 * * * /home/ubuntu/dfm/scripts/renew-cert.sh >> /home/ubuntu/dfm/renew-cert.log 2>&1
```
