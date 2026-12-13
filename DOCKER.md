# Docker setup

Whole app runs in containers, one command, https only.

## Quick start

```
cp .env.example .env     # SECRET_KEY, POSTGRES_PASSWORD and DJANGO_SUPERUSER_PASSWORD can stay empty, vault generates them
make
```

Open the address `make` prints at the end (`ready: https://localhost:<HTTPS_PORT>`). Browser will warn about the certificate (self-signed), just continue.

Always start with `make`: after `docker compose up` it restarts `vault-agent`, `backend` and `nginx`, so new secrets are loaded and nginx finds the new backend container.

## Containers

| Name | Image | What it does |
|---|---|---|
| nginx | built from `docker/nginx/Dockerfile` | only entry point (port 8443 inside, `HTTPS_PORT` on the host), https, WAF (ModSecurity + OWASP CRS), serves built react app, passes `/api`, `/admin` and `/ws` to backend |
| backend | built from `docker/backend/Dockerfile` | django on daphne (ASGI), runs `migrate` and `collectstatic` on start |
| db | `postgres:16-alpine` | database, data in volume `postgres_data` |
| redis | `redis:7-alpine` | for django channels (websockets) and state of running games |
| vault | `hashicorp/vault` | keeps the secrets encrypted on disk (volume `vault_data`), audit log in `vault_logs` |
| vault-init | `hashicorp/vault` | runs once on every start: unseals vault, copies secrets from `.env` (or generates them), then exits |
| vault-agent | `hashicorp/vault` | logs in with AppRole (read only), writes the secrets to RAM (tmpfs) for `backend` and `db` |

Only nginx is open to the outside. The rest talk to each other by name (`backend`, `db`, `redis`) inside the docker network. Vault containers are in a separate internal network `vault_net`, backend and nginx cannot reach vault at all.

## WAF (ModSecurity)

Every request goes through ModSecurity v3 with the OWASP Core Rule Set 4.31 inside nginx before it reaches django.

- Blocking mode, paranoia level 2 (`BLOCKING_PARANOIA` in `docker-compose.yml`). Level 3 rules only write to the log (`DETECTION_PARANOIA`).
- A blocked request gets `403` with a JSON body `{"detail": "..."}`, so the frontend shows the message. Login and register are limited to 10 requests per minute per IP, then `429` with a JSON body.
- Exceptions are in `docker/nginx/modsecurity/REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf`: password fields skip all rules, rules 932236 and 942131 are off for `first_name`, `last_name` and the group `name`, rule 920350 (IP address as host) is off.
- Security headers (HSTS, CSP for the react app, X-Frame-Options, nosniff, Referrer-Policy) are added in `docker/nginx/nginx.conf`.

```
docker logs nginx 2>&1 | grep 'Access denied'      blocked requests
```

A normal action blocked by mistake: repeat it, find the rule ids in `docker logs nginx` (lines with `"ruleId"`) and add the narrowest possible exception to the REQUEST-900 file (one rule, one field, one path). For testing only, `MODSEC_RULE_ENGINE=DetectionOnly` in `.env` and `make` turns blocking off (only logs), remove it afterwards.

## Secrets (Vault)

```
.env -> vault-init -> vault (encrypted) -> vault-agent -> tmpfs -> backend / db
```

- `SECRET_KEY`, `POSTGRES_PASSWORD` and `DJANGO_SUPERUSER_PASSWORD` live in vault at `secret/backend`. Other variables stay in `.env`.
- A value set in `.env` is copied to vault on every `make`. An empty `SECRET_KEY`, `POSTGRES_PASSWORD` or `DJANGO_SUPERUSER_PASSWORD` is generated once and kept. The generated admin password is shown by `make vault-get KEY=DJANGO_SUPERUSER_PASSWORD`.
- `backend` and `db` don't get secrets as environment variables of the container (`docker inspect` shows none). `db` reads `/run/secrets/db/db_password`, `backend` loads `/run/secrets/backend/backend.env` on start. Both files exist only in RAM.
- The unseal key and root token are in the `vault_keys` volume, mounted only in `vault-init`. This is needed to start everything with one command.
- If vault restarts by itself it stays sealed until the next `make`.
- `make clean` deletes the database and vault together. Never delete only the vault volumes: the database password would be lost.

```
make vault-list                 names of the secrets
make vault-get KEY=SECRET_KEY   show one value
make vault-set KEY=NAME         change a value, typed in hidden, restarts backend
```

`vault-set` refuses `POSTGRES_PASSWORD` (the database keeps the old one). If the key also has a value in `.env`, the next `make` copies the `.env` value back, so change it there instead.

`DJANGO_SUPERUSER_PASSWORD` is used only when the admin account is created. To change the password of an existing admin run `make manage CMD="changepassword admin"`.

## Files

```
docker-compose.yml            all services, volumes, network
.env.example                  template of config, real .env is ignored by git
Makefile                      shortcuts (up, down, logs, clean, re, manage, vault-*)
docker/backend/Dockerfile     python image with our django code
docker/backend/entrypoint.sh  migrate + collectstatic + start daphne
docker/nginx/Dockerfile       builds react, adds nginx and tls certificate
docker/nginx/nginx.conf       https, proxy rules, react fallback, security headers, rate limit, JSON 403/429
docker/nginx/modsecurity/     WAF rule exceptions
docker/vault/config/          vault server config
docker/vault/init/            vault-init script and the read only policy for backend
docker/vault/agent/           vault-agent config and templates of the secret files
```

## Commands

```
docker compose up -d --build     start (rebuilds changed images)
docker compose down              stop, data stays
docker compose down -v           stop and delete database and vault
docker compose logs -f backend   logs of one service
docker compose ps                what is running
```

Same with make: `make up`, `make down`, `make clean` (deletes database and vault), `make re` (from scratch), `make logs`.

Admin user:

```
make manage CMD=createsuperuser
```

`make manage CMD=...` runs any `manage.py` command with the secrets loaded. Plain `docker compose exec backend python manage.py` fails with `SECRET_KEY not set`.

Then log in at `https://localhost:<HTTPS_PORT>/admin/`. Swagger is at `/api/docs/`.

## .env

| Variable | Meaning |
|---|---|
| HTTPS_PORT | port on your machine, default 443 (if busy use 8443 and add it to `CSRF_TRUSTED_ORIGINS`) |
| SECRET_KEY | django secret, empty = generated by vault |
| DEBUG | `False` in containers |
| ALLOWED_HOSTS | hosts django answers to |
| CSRF_TRUSTED_ORIGINS | needed for admin login over https |
| POSTGRES_DB / USER / PASSWORD | used by db container and by django, empty password = generated by vault |
| DB_HOST / DB_PORT | `db` / `5432` |
| REDIS_URL | `redis://redis:6379/0` |
| DJANGO_SUPERUSER_USERNAME / EMAIL / PASSWORD | optional admin account, empty password = generated by vault |
| MODSEC_RULE_ENGINE | optional, `On` by default, `DetectionOnly` only for testing |

Never commit `.env`.

## After changing code

Code is copied into the image, so changes need a rebuild. `make` rebuilds only the images that changed (backend after a backend change, nginx after a frontend or nginx change).

New python package: add it to `src/backend/requirements.txt` and rebuild backend.

## Notes for the team

**Backend (websockets):** `daphne` is the server and django reaches redis through `REDIS_URL` from `.env` (host `redis`). Without this line django looks for redis on `127.0.0.1` and websockets do not work in docker. Nginx passes `/ws/` to backend.

**Frontend:** call the api with relative paths (`/api/...`), nginx handles them, so no hardcoded host or port. Vite dev server (`npm run dev`) has no proxy to the backend, so for testing with api use docker.

**Running django without docker:** `SECRET_KEY` is required, put any value in `.env`. Copy `.env.example` to `.env`, remove the `POSTGRES_*` and `DB_*` lines and django uses sqlite like before. Remove `REDIS_URL` too (django then uses redis on `127.0.0.1`).

## Problems

- `docker: command not found` in `make`: docker is not in PATH, add the docker `resources\bin` folder to PATH and open a new terminal.
- port 443 busy: set `HTTPS_PORT=8443` in `.env`, open https://localhost:8443.
- admin login gives 403: check `CSRF_TRUSTED_ORIGINS` matches the address and port in the browser.
- backend restarts in a loop: check `docker compose logs backend` and `docker compose logs vault-init`.
- `/api` or `/admin` gives 502 after a change: run `make`, not only `docker compose up` (nginx keeps the old backend address).
- backend or db don't start, `vault-agent` unhealthy: vault is probably sealed, run `make`.
- a form says "Some of the text you entered is not allowed": the WAF blocked it, see the WAF section above.
- "Too many attempts": login / register rate limit, wait a minute.
- want clean start: `make clean && make` (deletes database and vault), `make re` also downloads all images again.
