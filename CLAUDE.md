# LocalCDN — Claude Code Guide

A self-hosted CDN for local networks, built with Next.js 15, TypeScript, Prisma, and SQLite.
Optimised for serving Dashy favicons and static assets over a LAN.

---

## Project Structure

```
local-cdn/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── cdn/[...path]/route.ts   # File-serving endpoint (cached)
│   │   │   ├── favicon/route.ts         # Favicon lookup by tag/name
│   │   │   ├── upload/route.ts          # Multipart upload handler
│   │   │   ├── files/route.ts           # List files (paginated)
│   │   │   ├── files/[id]/route.ts      # Get / delete / patch single file
│   │   │   ├── stats/route.ts           # Usage statistics
│   │   │   ├── settings/route.ts        # Read/write settings
│   │   │   └── health/route.ts          # Docker health check
│   │   ├── page.tsx                     # Dashboard
│   │   ├── upload/page.tsx              # Upload UI
│   │   ├── files/page.tsx               # File browser
│   │   ├── settings/page.tsx            # Settings UI
│   │   ├── layout.tsx                   # Root layout
│   │   └── globals.css                  # Tailwind + custom animations
│   ├── components/
│   │   ├── layout/Sidebar.tsx           # Navigation sidebar
│   │   └── ui/
│   │       ├── FileCard.tsx             # Per-file card with preview + actions
│   │       ├── UploadZone.tsx           # Drag-and-drop uploader
│   │       └── StatCard.tsx             # Dashboard stat tile
│   ├── lib/
│   │   ├── prisma.ts                    # Prisma singleton
│   │   ├── files.ts                     # Storage helpers, MIME, category detection
│   │   └── utils.ts                     # cn(), formatBytes(), formatDate()
│   └── types/index.ts                   # Shared TypeScript types
├── prisma/
│   ├── schema.prisma                    # SQLite schema (File, Settings)
│   └── migrations/                      # SQL migration files
├── Dockerfile                           # Multi-stage Docker build
├── docker-compose.yml                   # Compose with persistent volume
├── docker-entrypoint.sh                 # Runs migrations then starts app
└── next.config.js                       # Standalone output + CORS headers
```

---

## Data Model

### `File`
| Column       | Type     | Notes                                      |
|-------------|----------|--------------------------------------------|
| id           | String   | UUID primary key                           |
| filename     | String   | UUID-based stored name (e.g. `abc123.png`) |
| originalName | String   | Original upload filename                   |
| mimeType     | String   | Detected MIME type                         |
| size         | Int      | Bytes                                      |
| path         | String   | Relative path on disk: `images/abc123.png` |
| category     | Enum     | IMAGE, FAVICON, DOCUMENT, FONT, OTHER      |
| tags         | String   | Comma-separated tags                       |
| downloads    | Int      | Incremented on each CDN serve              |
| createdAt    | DateTime |                                            |
| updatedAt    | DateTime |                                            |

### `Settings` (singleton, id=1)
| Column           | Type   | Default                |
|-----------------|--------|------------------------|
| maxUploadSizeMb  | Int    | 50                     |
| allowedTypes     | String | `image/*,...`          |
| cdnBaseUrl       | String | `""`                   |

---

## API Reference

| Method | Path                          | Description                        |
|--------|-------------------------------|------------------------------------|
| GET    | `/api/cdn/[...path]`          | Serve a stored file (CORS + cache) |
| GET    | `/api/favicon?name=<tag>`     | Favicon lookup by tag or name      |
| GET    | `/api/favicon?id=<uuid>`      | Favicon lookup by file ID          |
| POST   | `/api/upload`                 | Upload files (multipart/form-data) |
| GET    | `/api/files`                  | List files (page, pageSize, category, search) |
| GET    | `/api/files/:id`              | Get single file metadata           |
| DELETE | `/api/files/:id`              | Delete file from disk + DB         |
| PATCH  | `/api/files/:id`              | Update tags                        |
| GET    | `/api/stats`                  | Dashboard stats                    |
| GET    | `/api/settings`               | Read settings                      |
| PUT    | `/api/settings`               | Update settings                    |
| GET    | `/api/health`                 | Health check (used by Docker)      |

### Upload example (curl)
```bash
# Single file
curl -X POST http://localhost:3000/api/upload \
  -F "files=@favicon.png" \
  -F "tags=github,dashy"

# Multiple files
curl -X POST http://localhost:3000/api/upload \
  -F "files=@icon1.png" \
  -F "files=@icon2.ico" \
  -F "tags=network"
```

### Dashy integration examples
```yaml
# dashy config.yml — direct URL
items:
  - title: GitHub
    icon: http://192.168.1.100:3000/api/cdn/favicons/abc123.png

  # tag-based lookup (auto-selects best match)
  - title: Gitea
    icon: http://192.168.1.100:3000/api/favicon?name=gitea
```

---

## Environment Variables

| Variable              | Default                       | Description                          |
|-----------------------|-------------------------------|--------------------------------------|
| `DATABASE_URL`        | `file:./localcdn.db`          | Prisma SQLite connection string      |
| `UPLOADS_DIR`         | `./uploads`                   | Absolute path to file storage        |
| `NEXT_PUBLIC_CDN_URL` | `http://localhost:3000`       | Public base URL for generated links  |

In Docker, `DATABASE_URL` and `UPLOADS_DIR` both point under `/data` (a named volume).

---

## Development Workflow

```bash
# Install deps
npm install

# Set up env
cp .env.example .env.local

# Run migrations
npm run db:migrate

# Start dev server
npm run dev

# Open Prisma Studio (DB GUI)
npm run db:studio
```

### Adding a new API route
1. Create `src/app/api/<name>/route.ts`
2. Export named functions: `GET`, `POST`, `PUT`, `DELETE`, `PATCH`
3. Always add `export const runtime = 'nodejs'` and `export const dynamic = 'force-dynamic'` at the top
4. Use `prisma` from `@/lib/prisma` for DB access
5. Use `mapToCDNFile()` from `@/lib/files` when returning file records

### Adding a new page
1. Create `src/app/<name>/page.tsx`
2. Import `<Sidebar />` from `@/components/layout/Sidebar`
3. Add a nav entry in `src/components/layout/Sidebar.tsx` (`navItems` array)
4. Use `'use client'` directive for interactive pages

### Adding a new DB field
1. Edit `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name <description>`
3. Update `mapToCDNFile()` in `src/lib/files.ts`
4. Update `CDNFile` type in `src/types/index.ts`

---

## Docker

```bash
# Build and run
docker compose up -d --build

# View logs
docker compose logs -f localcdn

# Set your LAN IP so URLs work from other devices
CDN_BASE_URL=http://192.168.1.100:3000 docker compose up -d --build

# Stop
docker compose down

# Wipe data (destructive)
docker compose down -v
```

Data is stored in a Docker named volume `localcdn_data` mounted at `/data`.
Migrations run automatically on container start via `docker-entrypoint.sh`.

---

## Code Conventions

- **All API routes**: `export const runtime = 'nodejs'` — never use Edge runtime (needs `fs`)
- **Prisma**: Always use the singleton from `@/lib/prisma`, never `new PrismaClient()` in components
- **Styling**: Tailwind utility classes + `cn()` helper from `@/lib/utils` for conditional classes
- **File paths**: Always use relative paths in DB (`images/abc.png`), resolve with `UPLOADS_DIR` at runtime
- **Async params**: Next.js 15 — route params are `Promise<{...}>`, always `await params`
- **Error handling**: All API routes wrap logic in try/catch and return `{ error: string }` on failure
- **CORS**: All `/api/cdn/*` and `/api/favicon` responses include `Access-Control-Allow-Origin: *`

---

## Common Tasks for Claude Code

### "Add bulk delete"
- Add `DELETE /api/files` route accepting `{ ids: string[] }` in body
- Loop over IDs, call `deleteFile()` + `prisma.file.delete()` for each
- Add a "Select all" checkbox mode to `FileCard` and a bulk action bar in `files/page.tsx`

### "Add image resizing on upload"
- Install `sharp` (already in deps)
- In `src/app/api/upload/route.ts`, after reading the buffer, pipe through `sharp().resize()`
- Store both original and resized versions, add a `thumbnailPath` field to the `File` model

### "Add an authentication layer"
- Install `next-auth` or implement simple token-based auth middleware
- Create `src/middleware.ts` to protect all routes except `/api/health` and `/api/cdn/*`
- Store the API token in an environment variable `AUTH_TOKEN`

### "Add S3-compatible backend storage"
- Install `@aws-sdk/client-s3`
- Create `src/lib/storage.ts` with `saveFile` / `deleteFile` / `getFileUrl` backed by S3
- Replace imports in `upload/route.ts` and `cdn/[...path]/route.ts`
- Keep SQLite for metadata, use S3 for blobs
