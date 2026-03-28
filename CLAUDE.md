# LocalCDN — Claude Code Guide

A self-hosted CDN for local networks, built with Next.js 15, TypeScript, Prisma, and SQLite.
Optimised for serving Dashy favicons and static assets over a LAN.

---

## Project Structure

```
local-cdn/
├── public/
│   └── icon.png                         # App logo (browser tab + sidebar)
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
│   │   ├── page.tsx                     # Dashboard (Server Component)
│   │   ├── upload/page.tsx              # Upload UI
│   │   ├── files/page.tsx               # File browser
│   │   ├── settings/page.tsx            # Settings UI
│   │   ├── layout.tsx                   # Root layout + metadata icons
│   │   └── globals.css                  # Tailwind + custom animations
│   ├── components/
│   │   ├── layout/Sidebar.tsx           # Navigation sidebar (next/image logo)
│   │   └── ui/
│   │       ├── FileCard.tsx             # Per-file card with preview, actions + inline tag editing
│   │       ├── UploadZone.tsx           # Drag-and-drop uploader
│   │       └── StatCard.tsx             # Dashboard stat tile (Server Component)
│   ├── lib/
│   │   ├── prisma.ts                    # Prisma singleton
│   │   ├── files.ts                     # Storage helpers, MIME, category detection
│   │   └── utils.ts                     # cn(), formatBytes(), formatDate(), copyToClipboard()
│   └── types/index.ts                   # Shared TypeScript types
├── prisma/
│   ├── schema.prisma                    # SQLite schema (File, Settings) — no enums
│   └── migrations/                      # SQL migration files
├── .gitattributes                       # LF line-ending rules (critical for Docker shell scripts)
├── Dockerfile                           # Multi-stage Docker build
├── docker-compose.yml                   # Compose with persistent volume
├── docker-entrypoint.sh                 # Runs migrations then starts app
└── next.config.js                       # Standalone output, serverExternalPackages, CORS headers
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
| category     | String   | `"IMAGE"` \| `"FAVICON"` \| `"DOCUMENT"` \| `"FONT"` \| `"OTHER"` — stored as plain string, SQLite has no enum type |
| tags         | String   | Comma-separated tags (split to `string[]` by `mapToCDNFile()`) |
| downloads    | Int      | Incremented on each CDN serve              |
| createdAt    | DateTime |                                            |
| updatedAt    | DateTime |                                            |

> **Important:** The `FileCategory` union type (`src/types/index.ts`) is the TypeScript-layer enforcement of valid category values. The DB stores a plain `String`. Never add a Prisma `enum` block — SQLite does not support native enums.

### `Settings` (singleton, id=1)
| Column           | Type     | Default                |
|-----------------|----------|------------------------|
| maxUploadSizeMb  | Int      | 50                     |
| allowedTypes     | String   | `image/*,text/*,...`   |
| cdnBaseUrl       | String | `""`                   |
| createdAt        | DateTime |                        |
| updatedAt        | DateTime |                        |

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
| PATCH  | `/api/files/:id`              | Update tags — body: `{ tags: string[] }` |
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

> **Important:** Prisma CLI reads `.env`, **not** `.env.local`. Always copy to `.env` for local development. `.env.local` is Next.js-only and is never read by the Prisma CLI.

---

## Development Workflow

```bash
# Install deps
npm install

# Set up env — must be .env, not .env.local (Prisma CLI requirement)
cp .env.example .env

# Run migrations
npm run db:migrate

# Regenerate Prisma client after schema changes
npm run db:generate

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
5. Pure display components (no hooks/events) should **not** have `'use client'` — keep them as Server Components so icon/component props can be passed from server pages without RSC serialization errors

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
- **CDN URLs**: Generated by `getFileUrl()` in `src/lib/files.ts` — path is `/api/cdn/<relative>`, never `/cdn/<relative>`
- **No Prisma enums**: SQLite does not support native enums. Use `String` in the schema and the `FileCategory` TypeScript union type for app-layer type safety
- **`serverExternalPackages`**: Must be a **top-level** key in `next.config.js`, never nested inside `experimental`. Required for `@prisma/client`, `prisma`, and `sharp` to avoid Webpack bundling native `.node` binaries
- **Server Components**: Pure display components with no hooks or event handlers (e.g. `StatCard`) must not have `'use client'`. Passing React component references (e.g. Lucide icons) as props across a server→client boundary causes a serialization error

---

## Key Library Notes

### `src/lib/files.ts` exports
| Export | Description |
|--------|-------------|
| `UPLOADS_DIR` | Resolved upload root from `UPLOADS_DIR` env var |
| `ensureUploadsDir()` | Creates upload dir + category subdirs if missing |
| `detectCategory()` | Infers `FileCategory` from MIME type and filename |
| `getCategoryDir()` | Maps `FileCategory` → subdirectory name |
| `generateFilename()` | UUID + original extension |
| `saveFile()` | Writes buffer to disk, returns relative path |
| `deleteFile()` | Removes file from disk if it exists |
| `getFileUrl()` | Builds full CDN URL: `<base>/api/cdn/<path>` |
| `formatFileSize()` | Human-readable bytes string |
| `mapToCDNFile()` | Converts raw Prisma record → `CDNFile` (splits tags string → array) |
| `getMimeType()` | MIME lookup via `mime-types`, falls back to `application/octet-stream` |

### `src/lib/utils.ts` exports
| Export | Description |
|--------|-------------|
| `cn()` | `clsx` + `tailwind-merge` class helper |
| `formatBytes()` | Human-readable bytes (B / KB / MB / GB) |
| `formatDate()` | Locale date string (en-ZA format) |
| `copyToClipboard()` | `navigator.clipboard.writeText` wrapper — client-side only |

### `FileCard` component props
| Prop | Type | Description |
|------|------|-------------|
| `file` | `CDNFile` | File to display |
| `onDelete` | `(id: string) => void` | Called after successful delete |
| `onUpdate` | `(file: CDNFile) => void` | Called after successful tag save |
| `className` | `string` | Optional extra Tailwind classes |

Tag editing is fully inline: click the pencil icon (visible on hover), edit comma-separated tags, press **Enter** to save or **Esc** to cancel. Calls `PATCH /api/files/:id`.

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
