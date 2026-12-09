# Postiz on the VPS

[Postiz](https://postiz.com) is a self-hosted social media scheduler. This folder runs
it with Docker Compose behind Caddy, which gets the HTTPS certificate for you.

Based on the official [gitroomhq/postiz-docker-compose](https://github.com/gitroomhq/postiz-docker-compose)
file (snapshot 2026-12-09), including the Temporal stack Postiz needs since v2.12.

## Requirements

- Ubuntu/Debian VPS, at least **2 vCPU / 4 GB RAM** recommended (Elasticsearch + Temporal + Postiz;
  upstream says 2 GB works but it is tight; add swap if you have less)
- A domain or subdomain (e.g. `postiz.example.com`) with a DNS **A record pointing to the VPS IP**
- Ports 80 and 443 free (nothing else like nginx already bound to them)

## Install

```bash
git clone https://github.com/bisathalwis/bisath-vps.git
cd bisath-vps/postiz
sudo ./install.sh postiz.example.com
```

The script installs Docker if missing, creates `.env` with random secrets, opens 80/443
in ufw if ufw is active, and starts everything. Then:

1. Open `https://postiz.example.com` and register your account (the first user owns the workspace).
2. Lock sign-ups: set `DISABLE_REGISTRATION=true` in `.env`, then `docker compose up -d`.

## Connect social accounts

Each platform needs its own developer app. Put its keys in `.env`
(e.g. `X_API_KEY` / `X_API_SECRET`, `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`, `YOUTUBE_CLIENT_ID` ...),
use `https://<your-domain>/integrations/social/<provider>` as the redirect/callback URL,
then `docker compose up -d`. Per-provider steps: https://docs.postiz.com/providers

## Day-to-day

| Task | Command (inside `postiz/`) |
|---|---|
| Status | `docker compose ps` |
| Logs | `docker compose logs -f postiz` |
| Update | `docker compose pull && docker compose up -d` |
| Stop | `docker compose down` (data is kept in volumes) |
| Temporal UI | `ssh -L 8080:127.0.0.1:8080 you@vps`, open http://localhost:8080 |

Backup the database:

```bash
docker exec postiz-postgres pg_dump -U postiz-user postiz-db-local | gzip > postiz-$(date +%F).sql.gz
```

Uploaded media lives in the `postiz_postiz-uploads` Docker volume.

## Already running nginx/another proxy on 80/443?

Remove the `caddy` service from `docker-compose.yml` and proxy your domain to
`http://127.0.0.1:4007` instead (allow large uploads, e.g. `client_max_body_size 1G;`).
