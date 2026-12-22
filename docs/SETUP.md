# Setup & Teardown Guide

This document describes the reproducible zero-to-running setup (from an empty environment) and the complete teardown/cleanup process for Umima.Clean.

---

## 1. Prerequisites

Ensure your host system has the following tools installed:

- **Node.js**: `>=24.0.0` (as defined in `package.json` `engines`).
- **npm**: matches Node.js 24 (committed `package-lock.json`).
- **Podman** (rootless) with a compose provider (e.g., `podman-compose` 1.6+). Docker-only features are not used.
- **PostgreSQL 18 with PostGIS 3.7**: image `docker.io/postgis/postgis:18-3.7` (moving from 3.6: §5.9). In development, this is typically provided by the shared local PostgreSQL server (see `docs/ARCHITECTURE.md` §6.1).

---

## 2. Zero-to-Running Bootstrap

### Step 1: Clone and install dependencies

```sh
git clone <repository-url> umimaclean
cd umimaclean
npm install
npx playwright install chromium
```

### Step 2: Environment configuration

Copy the template environment file and generate the application key:

```sh
cp .env.example .env
node ace generate:key
```

Ensure the database connection variables in `.env` match your local PostgreSQL server:

```ini
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=user
DB_PASSWORD=password
DB_DATABASE=umimaclean_dev
```

Test runs use `.env.test` automatically, which configures `PORT=3334` and `APP_URL=http://${HOST}:${PORT}` (so `npm test` runs without port collisions against a running dev server on 3333, D71) and defaults to `DB_DATABASE=umimaclean_dev_test`.

`TRUSTED_PROXIES` lists the addresses allowed to set `X-Forwarded-For` (comma-separated IPs, CIDR ranges or `loopback`; default `loopback`). Behind a reverse proxy on the same machine nothing needs to change. **In production** `cloudflared` runs in the app's pod and reaches it from loopback, so the default is right and the variable stays unset (ARCHITECTURE D144; the check is in §5.7). If a proxy ever runs in its own container instead, set `TRUSTED_PROXIES` to its fixed address: without it every request looks like it comes from the proxy and the per-IP sign-in limit (ACC-3) would block all customers together.

### Step 3: Create databases and enable extensions

Run `database/create_databases.sql` against the administrative `postgres` database:

```sh
podman compose --profile tools run --rm -T psql -d postgres -f /database/create_databases.sql
```

_(Alternatively, via host psql: `PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -f database/create_databases.sql`)_

This creates `umimaclean_dev` and `umimaclean_dev_test` from `template0` and enables `postgis`, `pg_trgm`, and `unaccent`.

### Step 4: Run migrations and seed demo data

```sh
node ace migration:run
node ace db:seed
```

This creates the application tables and seeds the demo data: the owner, one active staff member (Staf 1, 0813-1234-5678), the price list, the store settings, the service areas and the demo accounts below with their orders. `database/seeders/main/index_seeder.ts` runs the seeders in order and, in development only, prints the demo accounts when it finishes (tests and production print nothing). Running it again adds nothing.

| Account | Phone | Orders |
| --- | --- | --- |
| Pelanggan (semua status), Rina | 0821-1122-3344 | one order in each of the 11 statuses, three saved addresses; the courier trips on the way are held by Staf 1 |
| Pelanggan baru, Dimas | 0852-9988-7766 | none, no address |
| Staf nonaktif (a deactivated staff account) | 0878-1234-5670 | none; sign-in is refused |
| Walk-in (not registered) | 0812-3456-7890 | one walk-in order, paid in cash at the counter and collected: open it on `/lacak` with its number and `7890` |

The proof photos of the demo orders are copies of a landing picture, written under `UPLOAD_DIR`. To start over with this data, run `node ace migration:fresh --seed`.

### Step 5: (Optional) Map data and routing setup

For features involving spatial lookups, routing, and interactive maps:

1. **Build map tools image**:

   ```sh
   podman compose --profile tools build map-tools
   ```

2. **Download a dated monthly Java snapshot** (`docs/ARCHITECTURE.md` D87; pick the first of a recent month from <https://download.geofabrik.de/asia/indonesia/>):

   ```sh
   mkdir -p storage/osm
   curl -fL -o storage/osm/java-261101.osm.pbf https://download.geofabrik.de/asia/indonesia/java-261101.osm.pbf
   curl -fL -o storage/osm/java-261101.osm.pbf.md5 https://download.geofabrik.de/asia/indonesia/java-261101.osm.pbf.md5
   ```

3. **Import it into the `osm` schema** (D88–D91; development only, clipping needs about 4 GB of free memory):

   ```sh
   node ace osm:import 261101
   ```

   The command checks the snapshot's MD5 and that `maps/clip_polygon.geojson` covers every service area, clips the snapshot to `storage/osm/bandung-raya.osm.pbf`, loads the staging schema `osm_import` with osm2pgsql, writes the production artifact `storage/osm/osm-import-261101.dump` with its `.sha256`, and refills `osm` in one transaction. The address form's place search and the street label under the pin read this schema; without it the search says it is unavailable and the pin is placed by hand (D110). It prints the snapshot's SHA-256 for `docs/DEPENDENCIES.md` §4. After a change to `database/data/service_areas_full.geojson`, regenerate the clip polygon first:

   ```sh
   podman compose --profile tools run --rm -T psql -At -f /maps/clip_polygon.sql > maps/clip_polygon.geojson
   ```

4. **Build and start OSRM motorbike router**:

   ```sh
   mkdir -p storage/osrm
   cp storage/osm/bandung-raya.osm.pbf storage/osrm/
   podman compose --profile tools run --rm -T osrm-build osrm-extract --profile=/opt/motorbike.lua /data/bandung-raya.osm.pbf
   podman compose --profile tools run --rm -T osrm-build osrm-contract /data/bandung-raya.osrm
   rm storage/osrm/bandung-raya.osm.pbf
   podman compose up -d osrm
   curl -s --retry 10 --retry-connrefused 'http://127.0.0.1:5000/nearest/v1/driving/107.6186,-6.9026'
   ```

5. **Download base map PMTiles**:

   Protomaps publishes daily builds at `https://build.protomaps.com/<YYYYMMDD>.pmtiles` (historical builds remain archived and accessible; metadata is listed at `https://build-metadata.protomaps.dev/builds.json`). To pick a build, check that its tileset is version 4 (`pmtiles show`): the installed style, `@protomaps/basemaps` 5, is released for Tiles 4 (D96). For example, using build `20261112.pmtiles`:

   ```sh
   mkdir -p public/tiles
   podman compose --profile tools run --rm -T pmtiles extract https://build.protomaps.com/20261112.pmtiles /out/bandung-raya-20261112.pmtiles --bbox=107.20,-7.37,107.99,-6.76
   ```

   _(Optional verification: `podman compose --profile tools run --rm -T pmtiles show /out/bandung-raya-20261112.pmtiles`)_

   Then name the file in `.env` so the maps use it (`.env.test` leaves it empty, so tests always run without it). `.env` is read when the server starts: restart `npm run dev` after changing it. In development an empty setting or a missing file is logged and shown above the owner's map (D102):

   ```ini
   MAP_TILES_FILE=bandung-raya-20261112.pmtiles
   ```

6. **Fonts and sprites of the base map style** (D96; the style would otherwise load them from another host). Copy them from `protomaps/basemaps-assets` at a pinned commit into the git-ignored `public/tiles/`:

   ```sh
   mkdir -p storage/basemaps-assets && cd storage/basemaps-assets
   git init -q && git remote add origin https://github.com/protomaps/basemaps-assets
   git sparse-checkout set "fonts/Noto Sans Regular" "fonts/Noto Sans Medium" "fonts/Noto Sans Italic" sprites/v4
   git fetch -q --depth 1 --filter=blob:none origin 028c18f713baecad011301ff7a69acc39bcc2ae7 && git checkout -q FETCH_HEAD
   cd ../..
   mkdir -p public/tiles/fonts public/tiles/sprites
   cp -r storage/basemaps-assets/fonts/. public/tiles/fonts/
   cp storage/basemaps-assets/sprites/v4/light* public/tiles/sprites/
   ```

   Without them a base map still draws, but without street names and icons.

### OSM data in production

Production never runs the map tools (D89). Copy the artifact and its `.sha256` from `storage/osm/` to the server and load it with the commands in §5.5 (as the app's role `umimaclean`, in the container `umimaclean-postgres`).

The first restores the staging schema `osm_import`; the second (`maps/osm_schema.sql` and `maps/osm_build.sql`, copied with the artifact) refills `osm` in one transaction, so searches wait a moment and never see empty tables, and a failure changes nothing. **Rollback** (D90): run the same commands with the previous artifact. **Refresh** (D92): by hand, with a newer monthly snapshot, when there is a reason.

The same two steps in development, for example to load exactly what production has:

```sh
cd storage/osm && sha256sum -c osm-import-261101.dump.sha256 && cd ../..
podman compose --profile tools run --rm -T pg-client sh -c 'pg_restore --clean --if-exists --no-owner -d "$PGDATABASE" /data/osm-import-261101.dump'
podman compose --profile tools run --rm -T psql -q --single-transaction -f /maps/osm_schema.sql -f /maps/osm_build.sql
```

### Step 6: Start development server

```sh
npm run dev
```

The application is now available at `http://localhost:3333`.

> **Reverse proxy / Cloudflare Tunnel note (SSE):** Live updates (`/__transmit/events`) use `text/event-stream` with a 30-second heartbeat (`config/transmit.ts`). Any reverse proxy (Nginx, Caddy, Cloudflare Tunnel) in front of the app **must not compress or buffer `text/event-stream`** responses, or live updates will stall.

### Scheduled jobs (manual in development)

Run scheduled jobs manually when testing `PAY-6` or `PHOTO-3` locally (production runs them from systemd timers, §5):

```sh
node ace payments:remind   # PAY-6: send due payment reminders (10:00–15:00 Asia/Jakarta)
node ace photos:prune      # PHOTO-3: delete proof photo files older than 90 days
```

---

## 3. Verification Commands

Run the full verification suite to ensure code quality:

```sh
npm run lint         # ESLint (must exit 0 with no warnings)
npm run typecheck    # TypeScript checks for backend and Inertia frontend
npm test             # Japa test runner (unit, functional, and browser tests)
```

`npm run check` runs the three steps above with one line of output per step; a failing step prints its name and the end of its log (full logs in `tmp/check/`). `VERBOSE=1 npm run check` prints the full output. The tests run with Japa's `dot` reporter there; `npm test` keeps the default reporter.

A test run never changes a committed file. Browser tests save their screenshots and axe logs in the git-ignored `tmp/screenshots/`.

**Evidence for a milestone** is written only on request and only into the git-ignored `tmp/evidence/<milestone>/`; it is never committed (`docs/ARCHITECTURE.md` D84, `docs/evidence/README.md`).

- Verification logs: run each command through the evidence runner. The command's output goes only to `tmp/evidence/<milestone>/logs/<name>.log`, with a header (time, command, commit, uncommitted changes); the runner prints one line, `PASS|FAIL exit=<n> log=<path>`, plus the last 40 lines on failure, and exits with the command's exit code. An existing log is never overwritten.
- Screenshots and axe logs: set `EVIDENCE_MILESTONE` to the milestone and run the browser tests of that milestone. Each file is copied to `tmp/evidence/<milestone>/screenshots/` as well, and a test fails rather than overwrite a file that already exists.

```sh
node scripts/evidence_run.ts M4a lint -- npm run lint
node scripts/evidence_run.ts M4a browser-area -- env EVIDENCE_MILESTONE=M4a node ace test browser --files=tests/browser/<spec>.spec.ts
```

The runner starts the command without a shell, so set variables with `env NAME=value cmd`, which works the same in bash and fish.

---

## 4. Teardown and Cleanup

To reset the environment or completely tear down local resources:

### Stop application and background containers

1. Stop the Node.js dev server: `Ctrl+C` in the terminal.
2. Stop and remove OSRM and tool containers:
   ```sh
   podman compose down
   ```

### Drop databases

Drop the development and test databases from PostgreSQL:

```sh
podman compose --profile tools run --rm -T psql -d postgres -c 'DROP DATABASE IF EXISTS umimaclean_dev;'
podman compose --profile tools run --rm -T psql -d postgres -c 'DROP DATABASE IF EXISTS umimaclean_dev_test;'
```

_(Note: On a shared database server, do not drop other projects' databases)._

### Delete data files and build artifacts

Remove untracked map data, tiles, compiled assets, and dependency caches:

```sh
rm -rf storage/osm storage/osrm storage/basemaps-assets public/tiles
rm -rf build tmp public/assets node_modules
```

### Complete repository reset

To return the Git workspace to a completely clean state (identical to a fresh clone):

```sh
git clean -fdx
```

> **Warning**: `git clean -fdx` permanently deletes all untracked and git-ignored files, including `.env`, `node_modules`, and local test logs.

## 5. Production

Production runs one rootless Podman **pod** from the Quadlet units in `deploy/` (ARCHITECTURE D144): the app (`localhost/umimaclean:<version>`, built from `Containerfile`), PostgreSQL + PostGIS, OSRM and `cloudflared`. They share one network namespace and talk over `127.0.0.1`; no port is published, because the Cloudflare tunnel connects out. Commands below run on the server as the user that owns the pod, in a checkout of the release tag, and work in fish and bash unless marked.

| Unit (`deploy/`) | Runs | Data |
| --- | --- | --- |
| `umimaclean.pod` | the shared network namespace | – |
| `umimaclean-postgres.container` | PostgreSQL 18.7 + PostGIS 3.7 | named volume `umimaclean-postgres-data` |
| `umimaclean-osrm.container` | `osrm-routed`, port 5000 inside the pod | bind mount `~/umimaclean/osrm` (read-only) |
| `umimaclean-app.container` | the app, port 3333 inside the pod | `~/.config/umimaclean/app.env`; named volume `umimaclean-uploads` (proof photos); bind mount `~/umimaclean/tiles` (read-only) |
| `umimaclean-cloudflared.container` | the tunnel | Podman secret `umimaclean-tunnel-token` |
| `umimaclean-payments-remind.{service,timer}` | `node ace payments:remind` every 15 minutes (PAY-6) | – |
| `umimaclean-photos-prune.{service,timer}` | `node ace photos:prune` daily (PHOTO-3) | – |

### 5.1 Server prerequisites

- Debian 13 (or any systemd host) with rootless **Podman 5** or newer (Quadlet `Notify=healthy`), `git` and `openssl`.
- Lingering for the user, so the pod runs without a login: `sudo loginctl enable-linger <user>`.
- A **static public IPv4 address** for outgoing traffic: Belibayar accepts API calls only from whitelisted IPs, and the app calls it over IPv4 (D121). Find it on the server with `curl -4 -s https://ifconfig.me`.
- A Cloudflare zone for the domain, with the settings in §5.11.

### 5.2 Build the image

```sh
git clone <repository> umimaclean-src
cd umimaclean-src
git checkout v1.0.0
podman build --format docker -t localhost/umimaclean:1.0.0 .
```

`--format docker` keeps the image's `HEALTHCHECK` (the OCI format has no field for it). `.containerignore` keeps `.env*`, `storage/` and `public/tiles/` out of the build. If you tag the image differently, change `Image=` in `deploy/umimaclean-app.container`.

### 5.3 Data files from the development machine

None of these are in the repository or the image (AGENTS: map data is never committed). Copy them from the development machine, for example with `rsync -a`:

| Server path | From (development machine) | Made by |
| --- | --- | --- |
| `~/umimaclean/tiles/` | `public/tiles/` (the `.pmtiles` file named in `MAP_TILES_FILE`, `fonts/`, `sprites/`) | Step 5 (PMTiles extract, basemap assets) |
| `~/umimaclean/osrm/` | `storage/osrm/` (all `bandung-raya.osrm.*` files) | Step 5 (OSRM build) |
| `~/umimaclean/osm/` | `storage/osm/osm-import-YYMMDD.dump` and its `.sha256`, plus `maps/osm_schema.sql` and `maps/osm_build.sql` | `node ace osm:import` (Step 5) |

### 5.4 Secrets and environment

Nothing secret lives in `deploy/` or the image. The app reads every setting from one file outside the repository:

```sh
mkdir -p ~/.config/umimaclean
touch ~/.config/umimaclean/app.env
chmod 600 ~/.config/umimaclean/app.env
```

Its contents (no `${…}` references: Podman passes the values as they are):

```ini
NODE_ENV=production
TZ=UTC
HOST=0.0.0.0
PORT=3333
APP_URL=https://<domain>
APP_KEY=<openssl rand -base64 32>
LOG_LEVEL=info
SESSION_DRIVER=database
LIMITER_STORE=database
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=umimaclean
DB_PASSWORD=<openssl rand -hex 24>
DB_DATABASE=umimaclean
ADMIN_PHONE=<the owner's WhatsApp number>
# Set only for the first production seed (8–32 chars); remove after the owner changes the password.
ADMIN_INITIAL_PASSWORD=<initial secret password for the first seed>
WHATSAPP_ENABLED=false
TURNSTILE_SITE_KEY=<from the Cloudflare dashboard>
TURNSTILE_SECRET_KEY=<from the Cloudflare dashboard>
MAP_TILES_FILE=bandung-raya-20261112.pmtiles
OSRM_URL=http://127.0.0.1:5000
BELIBAYAR_API_KEY=<byr_live_…>
BELIBAYAR_SECRET=<…>
BELIBAYAR_WEBHOOK_SECRET=<…>
BELIBAYAR_SANDBOX=false
```

`TRUSTED_PROXIES` stays unset: `cloudflared` reaches the app from loopback (D144). With `WHATSAPP_ENABLED=true`, `FONNTE_TOKEN` is required too. The app refuses to start when a switched-on feature lacks its keys (D139).

Two Podman secrets: the tunnel token (Cloudflare Zero Trust → Networks → Tunnels → create a `cloudflared` tunnel; its public hostname `<domain>` points at the service `http://localhost:3333`) and the database superuser password, which nobody needs to know (local `psql` inside the container needs none):

```sh
nano ~/tunnel-token.txt
podman secret create umimaclean-tunnel-token ~/tunnel-token.txt
shred -u ~/tunnel-token.txt
openssl rand -base64 32 | podman secret create umimaclean-postgres-password -
```

### 5.5 Install the units and the database

```sh
mkdir -p ~/.config/containers/systemd ~/.config/systemd/user
cp deploy/*.pod deploy/*.container ~/.config/containers/systemd/
cp deploy/*.service deploy/*.timer ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user start umimaclean-pod.service
```

Then create the app's database and role (not a superuser; the extensions are created here, ARCHITECTURE D19), and give the role the `DB_PASSWORD` from `app.env` when `\password` asks:

```sh
podman exec -i umimaclean-postgres psql -v ON_ERROR_STOP=1 -U postgres -d postgres < deploy/create_database.sql
podman exec -it umimaclean-postgres psql -U postgres -c '\password umimaclean'
systemctl --user restart umimaclean-app.service
podman exec umimaclean-app node ace migration:run --force
podman exec umimaclean-app node ace db:seed
```

The seed (D145, updated by D160) creates the owner account from `ADMIN_PHONE` and `ADMIN_INITIAL_PASSWORD` (8–32 characters) and prints **no password** (`Akun pemilik dibuat: <phone> -> /staf/masuk (ganti kata sandi setelah masuk)`), so it can run safely as a non-interactive job whose output is stored. If no owner exists yet and `ADMIN_INITIAL_PASSWORD` is missing or invalid, the seed fails without echoing the value. After the first seed, sign in at `/staf/masuk`, change the password right away via **Profil**, **remove `ADMIN_INITIAL_PASSWORD`**, and add the staff in the settings. The seed also loads the store settings, pickup slots, price list and service areas, and never demo data. Running it again when the owner already exists is a no-op (even if `ADMIN_INITIAL_PASSWORD` is missing or set to a different value).

Load the place-search data (ARCHITECTURE D89) as the app's role, from `~/umimaclean/osm/`:

```sh
cd ~/umimaclean/osm
sha256sum -c osm-import-261101.dump.sha256
podman exec -i umimaclean-postgres pg_restore --clean --if-exists --no-owner -U umimaclean -d umimaclean < osm-import-261101.dump
cat osm_schema.sql osm_build.sql | podman exec -i umimaclean-postgres psql -q -v ON_ERROR_STOP=1 --single-transaction -U umimaclean -d umimaclean
```

Start the job timers (the containers start at boot through their `[Install]` sections; the timers need enabling once):

```sh
systemctl --user enable --now umimaclean-payments-remind.timer umimaclean-photos-prune.timer
```

### 5.6 Belibayar

In the Belibayar dashboard: whitelist the server's IPv4 address (§5.1) and set the webhook URL to `https://<domain>/webhooks/payment`. Before switching to the live keys, run one sandbox round trip from the server with the sandbox keys in a temporary file (`BELIBAYAR_API_KEY=byr_test_…` and `BELIBAYAR_SECRET=…`, chmod 600):

```sh
podman run --rm --env-file ~/belibayar-sandbox.env localhost/umimaclean:1.0.0 node --dns-result-order=ipv4first --no-network-family-autoselection scripts/belibayar_sandbox_check.js
shred -u ~/belibayar-sandbox.env
```

It prints `charge`, `simulate` and `inquiry` with `success true` and `qr_content is an EMV string: true`; `tidak ada di IP whitelist` means the address in the dashboard is not this server's.

### 5.7 Checks after every start

```sh
systemctl --user status umimaclean-pod.service umimaclean-app.service --no-pager
curl -s https://<domain>/health/live
curl -s https://<domain>/health/ready
systemctl --user list-timers 'umimaclean-*'
journalctl --user -u umimaclean-app.service -n 20 --no-pager
```

`/health/live` answers `{"status":"ok"}` (the container's health check, D143); `/health/ready` lists the disk, heap and database checks with `"status":"ok"`.

**The real client IP through the tunnel** (per-IP limits, ACC-3): from a phone or laptop, open `https://<domain>/area/cek?q=coblong`, then on the server:

```sh
podman exec umimaclean-postgres psql -U umimaclean -d umimaclean -Atc "SELECT key FROM rate_limits WHERE key LIKE '%area_check_%'"
```

The key must end in that device's public IP (compare with `https://ifconfig.me` on the device), never `127.0.0.1` or `::1`. If it shows a loopback or container address, the tunnel is not running inside the pod.

### 5.8 Backups and restore

Chapter 5 runs with real customers: back up the database and the proof photos **daily** (bash; in fish write `(date +%F)` instead of `$(date +%F)`), and copy `~/umimaclean/backups/` off the server:

```sh
mkdir -p ~/umimaclean/backups
podman exec umimaclean-postgres pg_dump --format=custom --exclude-extension='*' -U umimaclean -d umimaclean > ~/umimaclean/backups/umimaclean-$(date +%F).dump
podman volume export umimaclean-uploads > ~/umimaclean/backups/uploads-$(date +%F).tar
```

The dump leaves out the extensions: they belong to the superuser and `deploy/create_database.sql` creates them, so the app's role can restore everything else. Restore (the app stops first so nothing writes meanwhile; on a new server run §5.5 up to `\password` first):

```sh
systemctl --user stop umimaclean-app.service
podman exec -i umimaclean-postgres pg_restore --clean --if-exists --no-owner --single-transaction -U umimaclean -d umimaclean < ~/umimaclean/backups/umimaclean-2026-12-12.dump
podman volume import umimaclean-uploads ~/umimaclean/backups/uploads-2026-12-12.tar
systemctl --user start umimaclean-app.service
```

### 5.9 Updates, and the PostGIS 3.7 upgrade

**A new app version:** back up (§5.8), build the new tag (§5.2), change `Image=` in `~/.config/containers/systemd/umimaclean-app.container`, then `systemctl --user daemon-reload`, `systemctl --user restart umimaclean-app.service` and `podman exec umimaclean-app node ace migration:run --force`. From 1.0.0 on, every schema change is a **new** migration file; the `create_*` migrations are never edited again.

**PostGIS 3.6 → 3.7 on the shared development server** (ARCHITECTURE D3, §6.1; the owner runs this, it is outside this repository). Same PostgreSQL major (18.6 → 18.7), so the data stays in its volume; only the image changes, then each database's extension is updated:

1. In `~/.config/containers/systemd/postgres.container`, set `Image=docker.io/postgis/postgis:18-3.7@sha256:d15ce49573815bae77db4299ef43571efe5cb334eb9002a761492b6ce3f21269`.
2. `systemctl --user daemon-reload` and `systemctl --user restart postgres.service`; wait for `systemctl --user status postgres.service` to show it healthy.
3. In **every** database that has PostGIS, this project's and the other projects' (list them with `podman exec postgres psql -U user -d postgres -Atc "SELECT datname FROM pg_database WHERE NOT datistemplate"`):
   ```sh
   podman exec postgres psql -U user -d umimaclean_dev -c 'ALTER EXTENSION postgis UPDATE'
   podman exec postgres psql -U user -d umimaclean_dev_test -c 'ALTER EXTENSION postgis UPDATE'
   ```
4. Check: `podman exec postgres psql -U user -d umimaclean_dev -Atc 'SELECT postgis_full_version()'` shows `POSTGIS="3.7.0` and no "procs need upgrade".
5. `npm run check` once.

Production starts on 3.7 (`deploy/umimaclean-postgres.container`); a later PostGIS update there follows the same steps after a backup.

### 5.10 Teardown

This deletes the production data: back up first (§5.8).

```sh
systemctl --user disable --now umimaclean-payments-remind.timer umimaclean-photos-prune.timer
systemctl --user stop umimaclean-pod.service
rm ~/.config/containers/systemd/umimaclean*
rm ~/.config/systemd/user/umimaclean-*
systemctl --user daemon-reload
podman volume rm umimaclean-postgres-data umimaclean-uploads
podman secret rm umimaclean-tunnel-token umimaclean-postgres-password
podman image rm localhost/umimaclean:1.0.0
rm -r ~/.config/umimaclean ~/umimaclean
```

Delete the tunnel in the Cloudflare dashboard and remove the server's IP from the Belibayar whitelist.

### 5.11 Cloudflare zone settings

The app sends an enforced Content Security Policy (ARCHITECTURE D140): scripts run only from the app's own origin with the per-request nonce, plus Cloudflare Turnstile from `https://challenges.cloudflare.com`. Cloudflare features that rewrite pages or inject scripts would be blocked by it, so keep these **off** for the zone:

- **Speed → Optimization → Rocket Loader**: off.
- **Scrape Shield → Email Address Obfuscation**: off.
- **Web Analytics → automatic setup / JS snippet injection**: off.

No other script host is allowed. Adding one (analytics, chat widget, CDN) needs a decision in ARCHITECTURE §7 and a change to `config/shield.ts` first.
