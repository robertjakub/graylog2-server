# Graylog development setup — shareable baseline

How to boot the whole local dev stack: MongoDB + OpenSearch containers, the
backend (REST API **and** the built UI on `:9000`), and the frontend dev
server on `:8080`. This is the generic, shareable version; maintainers may
keep a machine-local runbook beside it (untracked — e.g. `dev-start.md` at
the repo root) with absolute paths and local config specifics.

Repo layout (from the repo root):

- `graylog2-server/` — backend (Java, Maven wrapper included)
- `graylog2-web-interface/` — frontend (TypeScript/React, Yarn v1)
- `graylog2-web-interface/dev/i18n/` — i18n catalogs, leak detectors, review
  packets (see its README)
- `graylog2-web-interface/dev/qa/` — headless visual-QA harness, route
  crawler + CRUD driver (see its README)

## 0. Prerequisites

- **Java 21** on `PATH` (the backend requires it)
- **Node.js + Yarn** (the web interface uses Yarn v1)
- A container runtime (Docker, Podman, or Apple `container`)

## 1. Containers — MongoDB + OpenSearch

Both must be **up before the backend** (it fails fast otherwise). The versions
below are what the dev stack is tested with; adjust to taste.

| name | image | host port | role |
|---|---|---|---|
| `graylog-mongo` | `docker.io/library/mongo:8` | 27017 | metadata store |
| `graylog-opensearch` | `docker.io/opensearchproject/opensearch:2.19.9` | 9200 | index/search store |

```bash
docker run -d --name graylog-mongo -p 27017:27017 docker.io/library/mongo:8

docker run -d --name graylog-opensearch -p 9200:9200 \
  -e DISABLE_SECURITY_PLUGIN=true \
  -e discovery.type=single-node \
  docker.io/opensearchproject/opensearch:2.19.9
# add -v graylog-os-data:/usr/share/opensearch/data to keep data across removals
```

`DISABLE_SECURITY_PLUGIN=true` + `discovery.type=single-node` let the backend
reach `http://localhost:9200` without auth/TLS — **dev only**.

Verify after (re)start:

```bash
curl -s -o /dev/null -w '%{http_code}\n' localhost:27017   # mongo: 000 is fine (not HTTP)
curl -s localhost:9200                                    # opensearch: JSON with "cluster_name"
```

## 2. Backend (dev)

### Config

Create a dev config file (e.g. `graylog-dev.conf` at the repo root — keep it
**out of git**; it carries secrets). At minimum, per the official Graylog
setup docs:

- `password_secret` — generate once and **keep it stable** while re-using the
  same MongoDB data. A different secret fails the preflight check with
  *"Invalid password_secret! Failed to decrypt values from MongoDB"* (fresh
  Mongo volume → any new secret is fine).
- `root_password_sha2` — `echo -n "admin" | shasum -a 256` yields the sha256
  behind the common dev login **admin / admin**; change it for anything shared.
- `http_publish_uri = http://127.0.0.1:9000/`, OpenSearch host
  `http://localhost:9200`, `mongodb_uri = mongodb://localhost:27017/graylog`.

### Build (only when backend Java or the bundled UI changed)

```bash
./mvnw package -pl graylog2-server -am -DskipTests
# ~2 min; also builds the web interface inside Maven and produces
# graylog2-server/target/graylog2-server-7.3.0-SNAPSHOT-shaded.jar
```

Backend-only change, UI untouched? Skip the embedded frontend build (much
faster):

```bash
./mvnw package -pl graylog2-server -am -DskipTests -Dskip.web.build=true
```

### Run

```bash
java -jar graylog2-server/target/graylog2-server-7.3.0-SNAPSHOT-shaded.jar \
  server -f <your dev config>
```

Wait for `Graylog server up and running.` / `Services are healthy`, then:

```bash
curl -s -o /dev/null -w '%{http_code}\n' localhost:9000/api/system/lbstatus   # → 200
```

Gotchas:

- **`-f <config>` is required** — the `server` command defaults to
  `/etc/graylog/server/server.conf`, which usually doesn't exist (and isn't
  writable without root).
- **Use the `-shaded.jar`** — the plain jar lacks the airline CLI classes
  (`NoClassDefFoundError: com/github/rvesse/airline/Cli`).
- The backend also serves the **built** UI at `http://localhost:9000` (a
  snapshot baked at package time — use `:8080` for live UI iteration).

## 3. Frontend dev server (`:8080`)

The dev server proxies `/api`, `/config.js`, `/sso`, `/.well-known` and
`/v1/opamp` to the backend on `:9000` — **the backend must be up first**.

```bash
cd graylog2-web-interface
yarn install     # once / after dependency changes
yarn start       # → http://localhost:8080 (live reload)
```

- `disable_tsc=true yarn start` skips the TS checker for faster rebuilds
  (type-check separately with `yarn tsgo`).
- `EMFILE` during startup (low file-descriptor limit, no native watcher)?
  Use polling watchers: `WATCHPACK_POLLING=true CHOKIDAR_USEPOLLING=true
  yarn start` — they stat files instead of holding descriptors (costs a
  little CPU), or raise the cap (`ulimit -n 65536`) where permitted.

## 4. Health checks

```bash
curl -s -o /dev/null -w '%{http_code}\n' localhost:9000/api/system/lbstatus   # 200 backend+API
curl -s -o /dev/null -w '%{http_code}\n' localhost:9000/                      # 200 built UI
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/                      # 200 dev server
```

## 5. Troubleshooting cheat-sheet

| symptom | cause / fix |
|---|---|
| `Properties file /etc/graylog/server/server.conf doesn't exist!` | pass `-f <your dev config>` |
| `Invalid password_secret! Failed to decrypt values from MongoDB` | the config's secret doesn't match the one that encrypted the Mongo data — restore the original secret, or wipe the volume for a fresh start |
| `NoClassDefFoundError: com/github/rvesse/airline/Cli` | wrong jar — use `-shaded.jar` |
| `java: command not found` / version errors | Java 21 required on `PATH` |
| backend won't start / connection refused | start MongoDB + OpenSearch first |
| `EMFILE` during `yarn start` | fd cap — polling watchers (§3) or raise `ulimit -n` |
| `ChunkLoadError: … missing: …/assets/Chunk.js`, or `/api-browser` blank with `Unexpected token '<'` | dev-server quirk: lazy chunks are requested under `/assets/` while they sit flat in the build dir, and the SPA fallback answers with `index.html`. Pre-existing dev-server behavior — not a product regression |

## 6. Recovering a damaged worktree

`node_modules` and `target/api` (the `@graylog/server-api` client) are
**generated, not tracked**. If the tree gets damaged:

```bash
git status -s | grep -c "^ D"     # how many tracked files are gone?
git restore graylog2-web-interface
cd graylog2-web-interface
yarn install --frozen-lockfile
yarn generate:apidefs             # target/api — without it webpack dies with
                                  # "Can't resolve '@graylog/server-api'"
```

Then boot per §3. Commit early and often: anything uncommitted at wipe time
is gone.

## Related docs

- `graylog2-web-interface/dev/qa/README.md` — headless visual-QA harness
- `graylog2-web-interface/dev/i18n/README.md` — i18n tooling + review packets
- `graylog2-web-interface/AGENTS.md` + `CONVENTIONS.md` — frontend code
  conventions
