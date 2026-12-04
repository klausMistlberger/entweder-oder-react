---
name: deploy
description: Deploy Decide for Me (decideforme.net) to the EC2 host - build and smoke-test the arm64 image locally, stage it, switch with owner check-ins, verify, tag, roll back. Use when asked to deploy, release, ship, or roll back the app or its server config.
---

# Deploy decideforme.net

AGENTS.md "Deploy" is the source of truth for the commands. This skill adds the order of the gates and the lessons from the deploys of 2.3.0, 2.5.0, 2.8.0 and 2.9.0.

## Ground rules

- Check in with the owner before **each** step that changes the server: staging the image, the switch, cleanup. Show the exact commands first. If an approval times out, do not take the step and do not route around it.
- Never `docker compose up` without `--no-build` on the host (6.8 GB disk), never `--force-renewal`.
- Do not push unless asked. Tag only after the deploy is verified.
- Host: ssh alias `ec2-3-65-51-57` (user ubuntu), app dir `~/dfm`. `~/dfm` is a git clone of the repo, so config files can also arrive by `git pull` there (ask first; keep `.bak` copies either way).

## 1. Local preflight (no server access)

1. `git status --short` is empty and HEAD is the commit to deploy. For an app change, its version was bumped since the last deploy (`node -p "require('./package.json').version"`) and is not tagged yet (`git tag`).
2. `npm run verify` exits 0.
3. `colima status` (start colima if it is down), then `npm run build:docker`.
4. Smoke-test the image:
   ```sh
   docker image inspect dfm-decideforme:modernize --format '{{.Id}} {{.Architecture}}'   # arm64
   docker run -d --rm --name dfm-smoke -p 4398:3000 dfm-decideforme:modernize
   curl -sSI http://localhost:4398/                              # 200, Cache-Control: no-cache
   js=$(curl -s http://localhost:4398/ | grep -o '/assets/index-[^"]*\.js')
   curl -s "http://localhost:4398$js" | grep -o '<version>' | head -1
   curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4398/does-not-exist   # 200 (serve -s)
   docker stop dfm-smoke
   ```
5. Note what is live now, for the report and rollback: `curl -s https://decideforme.net/ | grep -o '/assets/index-[^"]*\.js'`.

## 2. Stage the image (check in first)

```sh
docker save dfm-decideforme:modernize | gzip > dfm.tar.gz      # about 70 MB
shasum -a 256 dfm.tar.gz
ssh ec2-3-65-51-57 'df -h / | tail -1'                         # need well over 1 GB free; usually about 2.6 GB
scp dfm.tar.gz ec2-3-65-51-57:~/dfm.tar.gz
ssh ec2-3-65-51-57 'sha256sum ~/dfm.tar.gz'                    # must match the local hash
```

Then on the host, `docker tag dfm-decideforme:latest dfm-decideforme:rollback && gunzip -c ~/dfm.tar.gz | docker load`.

**The image ID on the server differs from the local one after save/load. This is expected.** Do not use the ID as the identity check. Compare architecture (`arm64`), user (`node`), start command and layer digests (`docker image inspect --format '{{json .RootFS.Layers}}'`) instead. Staging changes no running container.

## 3. Switch (check in first)

On the host in `~/dfm`:

```sh
docker tag dfm-decideforme:modernize dfm-decideforme:latest
docker compose up -d --no-build --no-deps decideforme
./scripts/nginx-reload.sh
```

Expect about 1 s of 502 while the app container restarts. The proxy keeps running, so its start time must not change. Always reload nginx: it resolves `decideforme` only at start or reload.

## 4. Verify from outside

The sandbox may inject an empty CA bundle (curl exit 77, code `000`). If so, run curl with `env -u CURL_CA_BUNDLE -u SSL_CERT_FILE -u SSL_CERT_DIR` or `--cacert /etc/ssl/cert.pem`. Do not use `-k`.

```sh
curl -sI https://decideforme.net/                               # HTTP/2 200, cache-control: no-cache
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://decideforme.net/   # 301 https://decideforme.net/
js=$(curl -s https://decideforme.net/ | grep -o '/assets/index-[^"]*\.js')
curl -s "https://decideforme.net$js" | grep -o '<version>' | head -1             # new version in the bundle
echo | openssl s_client -connect decideforme.net:443 -servername decideforme.net 2>/dev/null | openssl x509 -noout -dates
ssh ec2-3-65-51-57 "docker inspect -f '{{.Config.Image}} {{.State.StartedAt}}' decideforme proxy"
```

Only the owner can check offline on a real phone after one visit, including the installed iOS home-screen app. Report that check as UNVERIFIED until the owner confirms it.

## 5. Finish

- With the owner's approval, delete the tarball on the server (`rm ~/dfm.tar.gz`) and locally. Keep `dfm-decideforme:rollback`. Re-check `df -h /`.
- `npm run tag` (annotated `v<version>` on HEAD). Push only if asked: `git push --follow-tags`, or `git push origin v<version>` for just the tag.
- Record in memory what was deployed: version, commit and image.

## Rollback

```sh
docker tag dfm-decideforme:rollback dfm-decideforme:latest && docker compose up -d --no-build --no-deps decideforme && ./scripts/nginx-reload.sh
```

Then repeat the checks from step 4 with the old version. Do not tag a rolled-back release.

## Config-only change (compose, nginx, scripts)

No version bump and no tag: the app is unchanged. For nginx, test locally first (AGENTS.md: `nginx:stable` with a self-signed cert under `.omo/`, `nginx -t`, curl). Copy the changed files to `~/dfm` with a `.bak` of each, or `git pull` there. Then run `docker compose up -d --no-build` and `./scripts/nginx-reload.sh`, and verify as in step 4. Remove the `.bak` files once the change is verified.
