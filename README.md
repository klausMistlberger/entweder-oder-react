# Your favorite decision maker

## Now in React and with many more options

### Deploy

Add .env file to application directory on EC2 instance.

Make the scripts executable.

```sh
chmod +x ./scripts/nginx-reload.sh ./scripts/renew-cert.sh
```

Run docker-compose up:

```sh
docker compose up -d
```

Renew the certificate (only renews within 30 days of expiry) and reload nginx:

```sh
./scripts/renew-cert.sh
```

Schedule it daily via `crontab -e`:

```
17 3 * * * /home/ubuntu/dfm/scripts/renew-cert.sh >> /home/ubuntu/dfm/renew-cert.log 2>&1
```
