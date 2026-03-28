# LocalCDN

A fast, self-hosted CDN for your local network — built with **Next.js 15**, **TypeScript**, **Prisma**, and **SQLite**. Designed as a drop-in replacement for go-fast-cdn, with first-class support for [Dashy](https://github.com/lissy93/dashy) favicon hosting.

---

## Features

- **Drag-and-drop uploads** — batch upload any static asset
- **Favicon-first** — auto-categorises `.ico`, `.png`, `.svg` favicons; tag-based lookup endpoint for Dashy
- **Immutable CDN URLs** — `Cache-Control: public, max-age=31536000` on all served files
- **CORS open** — all CDN endpoints allow any origin for LAN use
- **Download tracking** — counts served requests per file
- **Full-text search** — search by filename or tag
- **SQLite** — zero-config database, single file, persisted in a Docker volume
- **Docker-first** — single `docker compose up` deploy

---

## Quick Start

### Docker (recommended)

```bash
# Clone or copy this directory
cd local-cdn

# Set your LAN IP so URLs work from Dashy and other devices
echo "CDN_BASE_URL=http://192.168.1.100:3000" > .env

# Build and start
docker compose up -d --build

# Check it's healthy
curl http://localhost:3000/api/health
```

Open **http://localhost:3000** (or your LAN IP) in a browser.

---

### Local development

```bash
npm install
cp .env.example .env.local
npm run db:migrate
npm run dev
```

---

## Dashy Integration

Upload your favicons via the UI, then reference them in `dashy/conf.yml`:

```yaml
# Option A — direct file URL (most reliable)
items:
  - title: Gitea
    url: https://git.home.lan
    icon: http://192.168.1.100:3000/api/cdn/favicons/<uuid>.png

# Option B — tag-based lookup
# Tag your upload with "gitea" and use:
  - title: Gitea
    icon: http://192.168.1.100:3000/api/favicon?name=gitea
```

Tag-based lookup returns a 1×1 transparent PNG fallback if nothing matches — safe to use in Dashy without breaking the layout.

---

## API

| Method | Endpoint                         | Description                      |
|--------|----------------------------------|----------------------------------|
| `POST` | `/api/upload`                    | Upload files (multipart)         |
| `GET`  | `/api/cdn/[...path]`             | Serve a file (cached, CORS open) |
| `GET`  | `/api/favicon?name=<tag>`        | Get favicon by tag               |
| `GET`  | `/api/files`                     | List files (paginated, filtered) |
| `DELETE` | `/api/files/:id`               | Delete file                      |
| `GET`  | `/api/stats`                     | Usage statistics                 |
| `GET`  | `/api/health`                    | Health check                     |

### Upload via curl

```bash
curl -X POST http://localhost:3000/api/upload \
  -F "files=@github-favicon.png" \
  -F "tags=github,dashy"
```

---

## Development with Claude Code

This project includes a `CLAUDE.md` with full architecture notes, code conventions, and common task recipes. Install [Claude Code](https://claude.ai/code) and run:

```bash
claude
```

Claude Code will read `CLAUDE.md` automatically and understand the entire project structure, data model, and conventions.

---

## Data & Persistence

All data lives in a Docker named volume `localcdn_data` mounted at `/data`:

```
/data/
├── localcdn.db          ← SQLite database
└── uploads/
    ├── images/
    ├── favicons/
    ├── documents/
    ├── fonts/
    └── other/
```

**Backup:**
```bash
docker run --rm -v localcdn_data:/data -v $(pwd):/backup alpine \
  tar czf /backup/localcdn-backup.tar.gz /data
```

**Restore:**
```bash
docker run --rm -v localcdn_data:/data -v $(pwd):/backup alpine \
  tar xzf /backup/localcdn-backup.tar.gz -C /
```

---

## Environment Variables

| Variable              | Default                 | Description                           |
|-----------------------|-------------------------|---------------------------------------|
| `DATABASE_URL`        | `file:./localcdn.db`    | Prisma SQLite connection string       |
| `UPLOADS_DIR`         | `./uploads`             | Path to file storage directory        |
| `NEXT_PUBLIC_CDN_URL` | `http://localhost:3000` | Public base URL for generated links   |
| `CDN_BASE_URL`        | `http://localhost:3000` | Docker Compose override for above     |

---

## Migrating from go-fast-cdn

1. Export your existing files from go-fast-cdn's data directory
2. Start LocalCDN with `docker compose up -d`
3. Bulk-upload via the UI or `curl` loop:
   ```bash
   for f in /old-cdn-data/*; do
     curl -s -X POST http://localhost:3000/api/upload -F "files=@$f" > /dev/null
     echo "Uploaded $f"
   done
   ```
4. Update your Dashy config URLs to point at LocalCDN
