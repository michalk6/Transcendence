*This project has been created as part of the 42 curriculum by mikurek, lkoc, bkaleta, pruszkie.*

# Ultimate TTT - ft_transcendence

## Description

**Ultimate TTT** is a real-time multiplayer web platform built around **Ultimate Tic-Tac-Toe**, a 9×9 variant of tic-tac-toe made of nine small boards, where the cell you play decides which small board your opponent must play next. Win three small boards in a row to win the match.

The goal of the project was to build a complete, production-like web application as a team of four:
- a React single-page app,
- a Django REST + WebSocket backend,
- a PostgreSQL database,
- Redis for real-time state.

### Key features

- Account system - sign up, log in (by username or email), log out, password change, profile editing, avatar upload with a default avatar.
- Secure authentication with JWT stored in **HttpOnly cookies**, refresh-token rotation and blacklisting, CSRF protection.
- Social layer - user search with pagination, friend requests (send / accept / reject / cancel), friends list, block list, mutual friends, public profiles with **live online status** and a friends list that can be searched, filtered and sorted.
- Chat - global general chat, private 1-to-1 chats with friends, group chats (create, rename, add members, leave), messages delivered live over WebSockets. Private and group history is stored in the database, the general chat keeps the last 100 messages in Redis.
- Game - Ultimate Tic-Tac-Toe between two players on two different computers, with a live lobby, 60-second turn timer (timeout = forfeit), forfeit / cancel, coming back to your running match, and win / loss / draw detection on the server.
- Spectator mode - a "Live matches" tab where any logged-in user can watch a match in progress in real time.
- Ranking - wins counter, Top 3 on the home page, wins and rank on every profile.
- "How to play" rules with an illustrated board.
- Privacy Policy and Terms of Service pages linked from the footer, with required consent on registration.
- Interactive API documentation (Swagger / OpenAPI) at `/api/docs/`.
- Hardened security - every request goes through a ModSecurity WAF with the OWASP Core Rule Set, and the secrets (Django key, database and admin passwords) are kept encrypted in HashiCorp Vault instead of the containers' environment.

## Instructions

### Prerequisites

- Docker Engine with the Compose plugin (the `docker compose` command, Compose v2 or newer). Tested with Docker 29.10.1 and Docker Compose 5.8.1 (rootless Docker on the school computers).
- `make`. It starts the stack and gives the `vault-*` commands for reading secrets.
- Latest stable Google Chrome.
- A free HTTPS port on the host: `443`, or any port from `1024` up with rootless Docker (see Quick start).

No Node.js or Python is needed on the host, because the frontend is built and the backend runs inside the containers.

### Configuration

Copy the example environment file and fill in **every empty value that is not marked optional**. The table below says what each variable is for.

```bash
cp .env.example .env
```

| Variable | Meaning |
|---|---|
| `HTTPS_PORT` | Port on the host, default `443`. With rootless Docker or if `443` is busy, use any free port from `1024` up (e.g. `8443`) and use the same port in `CSRF_TRUSTED_ORIGINS`. |
| `SECRET_KEY` | Django secret key. Leave empty and Vault generates a random one on the first start, or set your own. |
| `DEBUG` | Keep `False` in containers. |
| `ALLOWED_HOSTS` | Hosts Django answers to. Add the machine's LAN IP to play from a second computer. |
| `CSRF_TRUSTED_ORIGINS` | Full origins (`https://host:port`) the browser uses. Add the LAN IP origin as well. |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | Database name, user and password. `POSTGRES_PASSWORD` can stay empty, Vault generates it. |
| `DB_HOST` / `DB_PORT` | `db` / `5432`. |
| `REDIS_URL` | `redis://redis:6379/0`. |
| `DJANGO_SUPERUSER_USERNAME` / `DJANGO_SUPERUSER_EMAIL` / `DJANGO_SUPERUSER_PASSWORD` | Optional. Admin account created on startup, if it does not exist yet. Admin panel at `/admin/`. The password can stay empty, Vault generates it (`make vault-get KEY=DJANGO_SUPERUSER_PASSWORD`). |

`.env` is ignored by git. Never commit it.

### Quick start

```bash
git clone https://github.com/michalk6/Transcendence transcendence
cd transcendence
cp .env.example .env
```

Edit `.env`. A complete file for the school computers can look like this:

```bash
HTTPS_PORT=8443

SECRET_KEY=
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1
CSRF_TRUSTED_ORIGINS=https://localhost:8443

POSTGRES_DB=transcendence
POSTGRES_USER=transcendence
POSTGRES_PASSWORD=
DB_HOST=db
DB_PORT=5432

REDIS_URL=redis://redis:6379/0

# optional admin account for /admin/
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_EMAIL=admin@example.com
DJANGO_SUPERUSER_PASSWORD=
```

Every value that is not marked optional must be filled in. The example above is a working file. `SECRET_KEY`, `POSTGRES_PASSWORD` and `DJANGO_SUPERUSER_PASSWORD` can stay empty: on the first start they are generated and stored in HashiCorp Vault, and can be read later with `make vault-get KEY=NAME` (e.g. `make vault-get KEY=DJANGO_SUPERUSER_PASSWORD` to log in at `/admin/` as the admin user). `DB_HOST` must be `db` (the name of the database container). If `POSTGRES_DB` is left empty, Django silently falls back to a local SQLite file instead of PostgreSQL.

`8443` is only an example. Rootless Docker (e.g. on the school computers) cannot open ports below 1024, so pick any free port from 1024 up and use the same port in `CSRF_TRUSTED_ORIGINS`. On a machine with regular Docker you can keep `443` and `https://localhost` instead.

Start everything with one command:

```bash
make                    # prints "ready: https://localhost:<port>" when everything is up
docker compose ps -a    # all services running, vault-init "Exited (0)"
```

Open **https://localhost:8443** (or the port you chose) in Chrome. The TLS certificate is self-signed, so choose *Advanced → Proceed* the first time.

### Playing from two computers

1. Find the IP of the machine running Docker (e.g. `hostname -I`, first address, e.g. `192.168.1.20`).
2. In `.env` add it to `ALLOWED_HOSTS` (`localhost,127.0.0.1,192.168.1.20`) and to `CSRF_TRUSTED_ORIGINS` (`https://localhost:8443,https://192.168.1.20:8443`).
3. `make`.
4. On the second computer open `https://192.168.1.20:8443`, accept the certificate warning and log in with a different account.

### Useful commands

```bash
make down                          # stop, data stays
make logs                          # follow logs
make clean                         # stop and delete the database and Vault data
make fclean                        # clean + remove all images of the project
make re                            # rebuild everything from scratch
make manage CMD=createsuperuser    # admin at /admin/
make vault-list                    # names of the secrets stored in Vault
make vault-get KEY=SECRET_KEY      # show one secret
make vault-set KEY=NAME            # change a secret (typed in hidden)
```

More details about the containers are in [DOCKER.md](DOCKER.md).

## Team Information

| Member | 42 login | Role(s) | Responsibilities |
|---|---|---|---|
| Michał Kurek | `mikurek` | **Tech Lead / Architect**, Backend Developer | Chose the backend stack (Django, DRF, Channels, SimpleJWT), designed the database schema and the app structure, built authentication, users, relations, chat and the game engine, wrote the API documentation, reviewed backend changes. |
| Łukasz Koc | `lkoc` | **Product Owner**, Frontend Developer | Made sure the app was easy to use for players (navigation, "How to play" page, Top 3 ranking on the home page, logged-out visitors not forced to the login page), checked finished features before they were merged, wrote the README for evaluators. |
| Bartosz Kaleta | `bkaleta` | **Project Manager / Scrum Master**, Frontend Developer | Organized team meetings on Discord roughly every two weeks and split the tasks, kept a list of backend gaps the frontend ran into and reported them to the backend developers, reviewed and merged backend PRs, managed risks by delivering the mandatory Privacy Policy and Terms of Service early, built the Cybersecurity module (ModSecurity WAF and HashiCorp Vault). |
| Piotr Ruszkiewicz | `pruszkie` | **DevOps**, Backend Developer | Built the Docker / nginx / HTTPS infrastructure, avatar upload, chat API improvements, match usernames, ranking endpoint, match limits and cancellation. |

The roles above follow the split suggested by the subject and we tried to stick to it, but in practice all four of us worked mainly as developers. Decisions, priorities and problems were discussed together at regular team meetings rather than handled by one person.

## Project Management

- **Work split** - the project was divided into backend (Django API, WebSockets, game logic), frontend (React SPA) and infrastructure (Docker, nginx, HTTPS). Each feature was developed on its own branch (e.g. `frontend/user-profile`, `frontend/game`, `frontend/profile-stats`) and merged into `main` through GitHub Pull Requests.
- **Code review** - pull requests were reviewed and merged by a different member than their author, e.g. backend PRs by Michał were approved by Bartosz, Piotr and Łukasz, frontend PRs by Łukasz and Bartosz were merged by Michał and Piotr. Backend gaps discovered by the frontend team were collected in a shared list and reported to the backend developers.
- **Meetings** - team meetings on Discord roughly every two weeks to sync on progress, split new tasks and discuss blockers.
- **Tools** - GitHub (repository, feature branches, Pull Requests with reviews), Swagger / OpenAPI docs as the contract between frontend and backend.
- **Communication** - Discord for the regular meetings, Messenger for quick ad-hoc questions between meetings.

## Technical Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | **React 18**, **Vite 5**, **React Router 7** | Component model, huge ecosystem, fast dev server and build. |
| Styling | **Bootstrap 5**, **React-Bootstrap**, Bootstrap Icons, small custom theme (`theme.css`) | Ready, responsive and accessible components, dark theme out of the box. |
| Backend | **Python 3.12 / Django**, **Django REST Framework** | Mature framework with ORM, migrations, admin and auth built in. |
| Real-time | **Django Channels**, **Daphne** (ASGI), **channels-redis** | WebSockets in the same codebase as the REST API. |
| Auth | **SimpleJWT** in HttpOnly cookies, token rotation + blacklist, CSRF | Tokens are not reachable from JavaScript (XSS), sessions can be revoked. |
| Database | **PostgreSQL 16** | Relational data (users, friendships, chat rooms, matches) with constraints and transactions; safe under concurrent users. |
| Cache / state | **Redis 7** | Channels layer, presence (online status with TTL), live game state, per-match locks against race conditions. |
| API docs | **drf-spectacular** (OpenAPI 3, Swagger UI) | Generated, always up-to-date documentation. |
| Image processing | **Pillow** | Avatar validation (type, size), resize and re-encode. |
| Infrastructure | **Docker Compose**, **nginx** (TLS 1.2/1.3, reverse proxy), **ModSecurity v3 + OWASP CRS 4.31** (WAF) | Whole stack with one command, only one HTTPS port exposed, every request inspected by the WAF before it reaches Django. |
| Secrets | **HashiCorp Vault 2.2** (KV v2, AppRole, Vault Agent, audit log) | Secrets stored encrypted, read-only access for the app, delivered to the containers in RAM only. |

## Database Schema

PostgreSQL, all tables are Django models (migrations in each app's `migrations/` folder).

### Relations overview

```mermaid
erDiagram
    USER ||--o{ USER_FRIENDS : "has friends"
    USER ||--o{ USER_BLOCKLIST : "blocks"
    USER ||--o{ FRIEND_REQUEST : "sends / receives"
    USER ||--o| AVATAR : "has"
    USER ||--o{ MATCH : "plays / wins"
    USER ||--o{ CHAT_ROOM_MEMBERS : "joins"
    USER ||--o{ MESSAGE : "writes"
    CHAT_ROOM_MEMBERS }o--|| CHAT_ROOM : "member of"
    MESSAGE }o--|| CHAT_ROOM : "posted in"

    USER {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password "salted hash"
        varchar first_name
        varchar last_name
        datetime date_joined
    }
    USER_FRIENDS {
        bigint id PK
        bigint from_user_id FK
        bigint to_user_id FK
    }
    USER_BLOCKLIST {
        bigint id PK
        bigint from_user_id FK
        bigint to_user_id FK
    }
    FRIEND_REQUEST {
        bigint id PK
        bigint sender_id FK
        bigint receiver_id FK
    }
    AVATAR {
        bigint id PK
        bigint user_id FK
        varchar file_name
        datetime updated_at
    }
    MATCH {
        bigint id PK
        bigint player_x_id FK
        bigint player_o_id FK
        bigint winner_id FK
        varchar status
    }
    CHAT_ROOM_MEMBERS {
        bigint id PK
        uuid chatroom_id FK
        bigint user_id FK
    }
    MESSAGE {
        uuid id PK
        uuid chat_room_id FK
        bigint sender_id FK
        text content
        datetime created_at
    }
    CHAT_ROOM {
        uuid id PK
        varchar room_type
        varchar name
        uuid last_message_id FK
        datetime created_at
        datetime last_message_at
    }
```

### Tables

**User** - accounts (custom Django user model)

| Field | Type | Notes |
|---|---|---|
| id | bigint | primary key |
| username | varchar(150) | unique |
| email | varchar(254) | unique |
| password | varchar(128) | salted PBKDF2 hash, never plain text |
| first_name, last_name | varchar(150) | optional |
| date_joined, last_login | datetime | |

**User friends** / **User blocklist** - many-to-many join tables between two users

| Field | Type | Notes |
|---|---|---|
| from_user_id | bigint | FK to User |
| to_user_id | bigint | FK to User |

Friends is symmetrical (a row is stored for both directions), the blocklist is one-way (A blocking B does not mean B blocks A).

**FriendRequest** - pending friend invitations

| Field | Type | Notes |
|---|---|---|
| id | bigint | primary key |
| sender_id | bigint | FK to User |
| receiver_id | bigint | FK to User |

Unique per (sender, receiver), and sender ≠ receiver (database constraints).

**Avatar** - uploaded profile picture (missing row = default avatar)

| Field | Type | Notes |
|---|---|---|
| id | bigint | primary key |
| user_id | bigint | FK to User, one-to-one |
| file_name | varchar(100) | PNG file in the `media_data` volume |
| updated_at | datetime | |

**ChatRoom** - private (2 users) or group conversation

| Field | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| room_type | varchar(20) | `PRIVATE` or `GROUP` |
| name | varchar(100) | groups only, nullable |
| last_message_id | uuid | FK to Message, nullable |
| created_at, last_message_at | datetime | rooms sorted by last activity |

**ChatRoom members** - many-to-many join table (`chatroom_id` FK to ChatRoom, `user_id` FK to User)

**Message** - chat history

| Field | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| chat_room_id | uuid | FK to ChatRoom |
| sender_id | bigint | FK to User, nullable (kept if the account is deleted) |
| content | text | |
| created_at | datetime | indexed |

**Match** - Ultimate Tic-Tac-Toe games

| Field | Type | Notes |
|---|---|---|
| id | bigint | primary key |
| player_x_id | bigint | FK to User, creator of the match |
| player_o_id | bigint | FK to User, nullable until someone joins |
| winner_id | bigint | FK to User, nullable (draw / not finished) |
| status | varchar(20) | `waiting`, `in_progress`, `finished`, `aborted` |

The live board of a running match is kept in Redis, only the final result is written to `Match`.

## Features List

| Feature | Description | Member(s) |
|---|---|---|
| Registration & login | Email + password sign-up with password validators, login by username or email, logout. | Michał (backend), Łukasz, Bartosz (frontend) |
| Session security | JWT in HttpOnly cookies, refresh rotation + blacklist, CSRF, automatic token refresh in the frontend. | Michał (backend), Bartosz, Łukasz (frontend) |
| User profile | Edit profile data, change password, public profile with wins, rank and a friends list (search, filter by mutual friends, sort by name, pagination, add friend). | Michał (backend), Bartosz, Łukasz (frontend) |
| Avatars | Upload (JPEG/PNG/WEBP, max 2 MB, resized), default avatar, stored in a Docker volume. | Piotr (backend), Bartosz (frontend) |
| Friends & blocklist | Friend requests, friends list, mutual friends, block / unblock, search with pagination. | Michał (backend), Bartosz, Łukasz (frontend) |
| Online status | Presence over WebSocket with heartbeat and TTL in Redis. | Michał (backend), Łukasz (frontend) |
| General chat | One global room for all logged-in users, live, last 100 messages kept in Redis. | Michał (backend), Łukasz (frontend) |
| Private & group chats | 1-to-1 chats with friends, group rooms with rename / add members / leave, history, live delivery. | Michał, Piotr (backend), Bartosz, Łukasz (frontend) |
| Ultimate Tic-Tac-Toe | Server-side rules, lobby, turn timer, forfeit / cancel, rejoin, results. | Michał, Piotr (backend), Łukasz (frontend) |
| Ranking | Wins per player, Top 3 on home page, rank on profiles. | Piotr (backend), Łukasz (frontend) |
| Rules page | Illustrated "How to play". | Łukasz |
| Privacy Policy & ToS | Real content, footer links, consent checkbox on sign-up. | Bartosz |
| 404 page | For unknown routes. | Łukasz |
| Docker & HTTPS | Compose stack, nginx TLS reverse proxy, single command start. | Piotr |
| API documentation | OpenAPI schema + Swagger UI. | Michał |
| Spectator mode | "Live matches" tab, watch any match in progress in real time. | Michał (backend), Łukasz (frontend) |
| WAF & secrets | ModSecurity + OWASP CRS in nginx, security headers, login rate limit, secrets in HashiCorp Vault, `make vault-*` commands. | Bartosz |

## Modules

| # | Module | Type | Points | Member(s) |
|---|---|---|---|---|
| 1 | Web - Framework for frontend and backend (React + Django) | Major | 2 | All |
| 2 | Web - Real-time features with WebSockets | Major | 2 | Michał, Łukasz, Bartosz |
| 3 | Web - Users interact with other users (chat, profiles, friends) | Major | 2 | Michał, Bartosz, Łukasz, Piotr |
| 4 | Web - ORM for the database (Django ORM) | Minor | 1 | Michał, Piotr |
| 5 | User Management - Standard user management and authentication | Major | 2 | Michał, Bartosz, Piotr |
| 6 | Gaming - Complete web-based game | Major | 2 | Michał, Łukasz |
| 7 | Gaming - Remote players | Major | 2 | Michał, Piotr, Łukasz |
| 8 | Gaming - Spectator mode | Minor | 1 | Michał, Łukasz |
| 9 | Web - Advanced search with filters, sorting and pagination | Minor | 1 | Michał, Łukasz |
| 10 | Cybersecurity - WAF/ModSecurity (hardened) + HashiCorp Vault for secrets | Major | 2 | Bartosz |
| | **Total** | | **17** | |

### How each module was implemented

1. **Frameworks** - React (Vite, React Router) on the frontend, Django + DRF on the backend. Chosen because the team wanted a mainstream, well-documented stack with built-in auth, ORM and admin.
2. **Real-time (WebSockets)** - Django Channels on Daphne with a Redis channel layer. The sockets are `/ws/chat/` (private / group chat + presence), `/ws/chat/general/`, `/ws/games/tictactoe/lobby/` (list of open matches pushed to everyone), `/ws/games/tictactoe/<id>/` (match). Authentication reads the JWT cookie during the handshake; an expired token gets an `unauthorized` error, the client refreshes the cookie and reconnects. Presence uses a heartbeat and a TTL in Redis so closed tabs go offline. Chosen because moves, chat messages and online status must reach other players instantly, without asking the server again and again.
3. **User interaction** - chat (general, private and group, with private and group history stored in the database), public profiles, friends system (requests, list, remove) and blocklist; blocked users cannot start chats. Chosen because a multiplayer game is more fun with friends: players can find each other, talk and come back to play again.
4. **ORM** - every table is a Django model with migrations; queries such as mutual friends, friendship/block status and ranking use ORM annotations (`Exists`, `Count`) instead of raw SQL. Chosen because it comes with Django, keeps the schema in code with migrations and protects from SQL injection.
5. **Standard user management** - profile update, avatar upload with a default avatar, friends with online status, profile page; passwords hashed and salted by Django (PBKDF2). Chosen because the ranking, friends and chat all need real accounts and profiles.
6. **Web-based game** - Ultimate Tic-Tac-Toe. Rules, move validation and win / draw detection live on the server (`apps/games/tic_tac_toe/game.py`), the client only sends moves. Clear win / loss conditions and a rules page. Chosen because the rules are easy to learn, but the game needs much more strategy than classic tic-tac-toe.
7. **Remote players** - two players on two computers play through the same match socket. Each move is processed under a Redis lock to avoid race conditions; a 60-second turn deadline handles a player who disappears (timeout = forfeit); a player who leaves can come back to their running match from the lobby (`?mine=true`); the socket reconnects after a session refresh. Chosen because players should play from their own computers, not share one keyboard.
8. **Spectator mode** - any user can open a match that is in progress and watch it live. The match WebSocket sends the current board to everyone who connects and broadcasts every move to the whole match group, so spectators get real-time updates without being able to move (only `player_x` and `player_o` can play). Chosen because the match socket already sent every move to both players, so watching live was a natural extension and a good way to learn the game.
9. **Advanced search** - the friends list on every public profile can be searched by name, filtered (all / mutual / not mutual friends), sorted (your friends first, name A-Z, name Z-A) and paginated. All options can be combined, and the work is done by the database through `GET /api/users/profile/<username>/friends/?search=&mutuality=&sort=&page=`, so only one page of results is sent to the browser. Chosen because friends lists are the main way to find people to play with.
10. **WAF + Vault** - nginx runs ModSecurity v3 with the OWASP Core Rule Set 4.31 in blocking mode (paranoia level 2 for blocking, 3 for logging). Every request gets an anomaly score and is rejected with 403 when it looks like SQL injection, XSS, path traversal or another known attack. A blocked request gets a JSON answer, so the forms show a readable message instead of hanging. Only three narrow exceptions exist: password fields skip the rules (any characters allowed in a password), two paranoia level 2 rules are off for first / last name and group name (so names like "Ania <3" or "tic tac toe pros" are accepted, while XSS and command injection there are still blocked), and the rule against an IP address as host is off. nginx also adds security headers (HSTS, CSP for the React app, X-Frame-Options, nosniff, Referrer-Policy) and limits login / register to 10 requests per minute per IP (429 with a JSON message). Secrets live in HashiCorp Vault (server mode, encrypted file storage, own internal network that backend and nginx cannot reach, audit log). On every `make` a one-shot `vault-init` container unseals Vault and copies the secrets from `.env` (empty ones are generated), then `vault-agent` logs in with a read-only AppRole and writes them to RAM-only (tmpfs) files: PostgreSQL reads its password from a file and Django loads its secrets on start, so `docker inspect` shows no secret. `make vault-list / vault-get / vault-set` let the team read or change a secret without typing it on the command line. Chosen because the app stores accounts, passwords and private chats, so attacks should be stopped before they reach Django and the secrets should not lie in plain text.

## Individual Contributions

### Michał Kurek (`mikurek`)
- Initial Django project, custom `User` model and migrations.
- JWT authentication, later moved to HttpOnly cookies with CSRF, refresh / logout / logout-all, password change with token invalidation, login by email.
- Users API - profile, public profile, search with filters, sorting and pagination.
- Relations - friend requests, friends, blocklist, mutual friends.
- Chat - models, REST API, WebSocket consumers, general chat, presence with heartbeat / TTL, WebSocket JWT auth.
- Ultimate Tic-Tac-Toe engine, match creation, turn time limit.
- OpenAPI / Swagger documentation for auth, users, relations, chat, WebSockets and the game.
- Challenges - WebSocket implementation due to limited and difficult-to-understand documentation, difficulties with testing and debugging, and learning Redis. Overcome through research, step-by-step implementation, manual testing of WebSockets and Redis integration using Postman, and AI assistance when other resources were insufficient.

### Łukasz Koc (`lkoc`)
- First React prototype and the application skeleton (routing, auth pages, header, side panel, footer).
- Login wired to the real API, route guards, 404 page.
- General chat and private chat integrated with the friends list, `SearchBox` component, per-sender message colors.
- Game lobby and game board over WebSockets with token refresh and reconnection.
- Wins and rank on profiles, Top 3 ranking on the home page, illustrated "How to play" rules.
- Spectator mode ("Live matches" tab, read-only live board), searchable friends list on profiles, frontend form validation.
- Challenges - A race condition in the token refresh, where two parallel 401s refreshed the same rotated token and logged the user out. It was solved with one refresh promise shared by all requests. Another challenge was learning React from scratch, for example WebSocket handlers reading outdated state, which was solved by keeping the current players in a ref.

### Bartosz Kaleta (`bkaleta`)
- Registration wired to the API, switch of the frontend to cookie-based sessions with CSRF.
- Friend search with pagination, friends and blocklist tabs with session refresh.
- Group chat rooms (create, search, rename, add members) and live message delivery over WebSocket.
- Shared `ConfirmModal` component.
- User profile with avatar, details editing and password change.
- Privacy Policy and Terms of Service pages.
- Cybersecurity module - ModSecurity WAF with OWASP CRS, security headers and rate limit in nginx, HashiCorp Vault for secrets (vault-init, vault-agent, read-only AppRole, tmpfs secret files, `make vault-*` commands).
- WAF follow-up - blocked requests answered with JSON so the forms show a readable message, fewer false positives for names and group names, avatar uploaded under a safe file name.
- `make` targets for Vault (`vault-list` / `vault-get` / `vault-set`) and `make manage`, a "ready" message when the stack is up, `make fclean` also removes the images.
- LF line endings forced in `.gitattributes`, so the project also starts from a Windows clone.
- Friend request that no longer exists (blocked or cancelled) handled with a message instead of an error.
- WebSocket reconnection after a lost connection.
- "Sign in to play" button on the home page for logged-out visitors.
- Challenges - Switching login from tokens saved in the browser to secure cookies. The app could no longer read the token itself, so it had to ask the server on startup whether the user is logged in, send a CSRF token with every change, and refresh the session automatically when it expires. Another challenge was making chat messages appear live. The first message of a new private chat creates the room on the server, so the app had to pick up the new room from that first reply. Another challenge was tuning the WAF: at paranoia level 2 it blocked normal input like "tic tac toe pros" or "Ania <3", and the forms hung because the block page was HTML. It was solved with narrow per-field rule exclusions found in the audit log, and JSON error pages in nginx.

### Piotr Ruszkiewicz (`pruszkie`)
- Docker Compose stack (PostgreSQL, Redis, Django on Daphne, nginx), self-signed TLS, HTTPS-only entry point, Makefile, `DOCKER.md`.
- Avatar upload with validation and default avatar.
- Backend improvements - sender username in chat messages, room type filter, friend list excluding chat members.
- Game backend - player usernames and join rules, one open match per user, cancelling a waiting match, ranking endpoint.
- Token safety - old access and refresh tokens are rejected when the user's password hash no longer matches.
- Emails stored and compared in lowercase, so one address cannot create two accounts.
- WebSocket consumers handle invalid, empty and binary messages without closing the connection.
- HTTP to HTTPS redirect in nginx, admin account created from `.env`, pinned backend package versions.
- Challenges - Making WebSockets work inside Docker. `REDIS_URL` was missing in `.env.example`, so Django tried to reach Redis on `127.0.0.1`, which inside a container means the container itself, and the connection failed. The fix was `REDIS_URL=redis://redis:6379/0`, where `redis` is the name of the Redis service in the Docker network, so containers can find each other by service name instead of by IP address.

## Resources

- [Django documentation](https://docs.djangoproject.com/)
- [Django REST Framework](https://www.django-rest-framework.org/)
- [Django Channels](https://channels.readthedocs.io/)
- [Simple JWT](https://django-rest-framework-simplejwt.readthedocs.io/)
- [drf-spectacular](https://drf-spectacular.readthedocs.io/)
- [React documentation](https://react.dev/)
- [React-Bootstrap](https://react-bootstrap.netlify.app/) and [Bootstrap 5](https://getbootstrap.com/docs/5.3/)
- [Vite](https://vite.dev/)
- [Docker Compose](https://docs.docker.com/compose/) and [nginx](https://nginx.org/en/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/16/) and [Redis](https://redis.io/docs/)
- [MDN - WebSockets API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API), [MDN - HTTP cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies)
- [OWASP - CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP ModSecurity - Reference Manual (v3)](https://github.com/owasp-modsecurity/ModSecurity/wiki/Reference-Manual-(v3.x))
- [OWASP Core Rule Set documentation](https://coreruleset.org/docs/) - paranoia levels, anomaly scoring, rule exclusions
- [OWASP CRS Docker image (modsecurity-crs-docker)](https://github.com/coreruleset/modsecurity-crs-docker) - configuration through environment variables
- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
- [MDN - Content-Security-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy)
- [nginx - limit_req module (rate limiting)](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)
- [HashiCorp Vault documentation](https://developer.hashicorp.com/vault/docs) - seal / unseal, KV v2, policies, audit devices
- [Vault AppRole auth method](https://developer.hashicorp.com/vault/docs/auth/approle) and [Vault Agent templates](https://developer.hashicorp.com/vault/docs/agent-and-proxy/agent/template)
- [PostgreSQL Docker image - Docker secrets (`POSTGRES_PASSWORD_FILE`)](https://hub.docker.com/_/postgres)
- [Ultimate tic-tac-toe - Wikipedia](https://en.wikipedia.org/wiki/Ultimate_tic-tac-toe)

### Use of AI

- **Learning new technologies** - explanations of React concepts (hooks, controlled vs. uncontrolled forms, routing), Django Channels, JWT in HttpOnly cookies and CSRF, while writing the code ourselves.
- **Understanding teammates' code** - summaries of parts of the codebase written by another member, e.g. backend endpoints and WebSocket consumers when connecting them to the frontend.
- **Debugging** - explaining error messages and finding the cause of bugs, e.g. the token-refresh race condition.
- **Code review** - pointing out gaps and edge cases, which were then discussed with the team and fixed by the author.
- **Documentation** - help with drafting and proofreading `DOCKER.md` and this README.