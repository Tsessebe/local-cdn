// src/lib/files.ts
import path from 'path';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import mime from 'mime-types';
import { v4 as uuidv4 } from 'uuid';
import type { FileCategory, CDNFile } from '@/types';

export const UPLOADS_DIR = process.env.UPLOADS_DIR ?? path.join(process.cwd(), 'uploads');

export async function ensureUploadsDir(): Promise<void> {
  if (!existsSync(UPLOADS_DIR)) {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  }
  // Create sub-directories per category
  for (const cat of ['images', 'favicons', 'documents', 'fonts', 'other']) {
    const dir = path.join(UPLOADS_DIR, cat);
    if (!existsSync(dir)) {
      await fs.mkdir(dir, { recursive: true });
    }
  }
}

export function detectCategory(mimeType: string, originalName: string): FileCategory {
  const lower = originalName.toLowerCase();
  if (lower.includes('favicon') || lower.endsWith('.ico')) return 'FAVICON';
  if (mimeType.startsWith('image/')) return 'IMAGE';
  if (mimeType.startsWith('font/') || lower.match(/\.(woff2?|ttf|otf|eot)$/)) return 'FONT';
  if (
    mimeType === 'application/pdf' ||
    mimeType === 'application/msword' ||
    mimeType.includes('officedocument') ||
    mimeType.startsWith('text/')
  )
    return 'DOCUMENT';
  return 'OTHER';
}

export function getCategoryDir(category: FileCategory): string {
  const map: Record<FileCategory, string> = {
    IMAGE: 'images',
    FAVICON: 'favicons',
    DOCUMENT: 'documents',
    FONT: 'fonts',
    OTHER: 'other',
  };
  return map[category];
}

export function generateFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  return `${uuidv4()}${ext}`;
}

export async function saveFile(buffer: Buffer, filename: string, category: FileCategory): Promise<string> {
  await ensureUploadsDir();
  const dir = getCategoryDir(category);
  const fullPath = path.join(UPLOADS_DIR, dir, filename);
  await fs.writeFile(fullPath, buffer);
  return path.join(dir, filename); // relative path stored in DB
}

export async function deleteFile(relativePath: string): Promise<void> {
  const fullPath = path.join(UPLOADS_DIR, relativePath);
  if (existsSync(fullPath)) {
    await fs.unlink(fullPath);
  }
}

export function getFileUrl(relativePath: string, baseUrl?: string): string {
  const base = baseUrl ?? process.env.NEXT_PUBLIC_CDN_URL ?? '';
  return `${base}/api/cdn/${relativePath.replace(/\\/g, '/')}`;
}

/**
 * Derives the public base URL from an incoming request.
 * Respects x-forwarded-proto / x-forwarded-host headers set by reverse proxies
 * (e.g. Portainer, Nginx, Traefik) so the generated CDN links always match
 * whatever host/port the browser is actually using.
 *
 * Falls back to NEXT_PUBLIC_CDN_URL env var, then to a plain http:// URL
 * built from the Host header.
 */
export function getBaseUrlFromRequest(req: Request): string {
  // Explicit env override takes lowest priority so runtime host always wins
  const proto =
    req.headers.get('x-forwarded-proto') ??
    (process.env.NEXT_PUBLIC_CDN_URL?.startsWith('https') ? 'https' : 'http');
  const host =
    req.headers.get('x-forwarded-host') ??
    req.headers.get('host') ??
    (process.env.NEXT_PUBLIC_CDN_URL
      ? new URL(process.env.NEXT_PUBLIC_CDN_URL).host
      : 'localhost:3000');
  return `${proto}://${host}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function mapToCDNFile(
  dbFile: {
    id: string;
    filename: string;
    originalName: string;
    mimeType: string;
    size: number;
    path: string;
    category: string;
    tags: string;
    downloads: number;
    createdAt: Date;
    updatedAt: Date;
  },
  baseUrl?: string
): CDNFile {
  return {
    id: dbFile.id,
    filename: dbFile.filename,
    originalName: dbFile.originalName,
    mimeType: dbFile.mimeType,
    size: dbFile.size,
    path: dbFile.path,
    category: dbFile.category as FileCategory,
    tags: dbFile.tags ? dbFile.tags.split(',').filter(Boolean) : [],
    downloads: dbFile.downloads,
    createdAt: dbFile.createdAt.toISOString(),
    updatedAt: dbFile.updatedAt.toISOString(),
    url: getFileUrl(dbFile.path, baseUrl),
  };
}

export function getMimeType(filename: string): string {
  return mime.lookup(filename) || 'application/octet-stream';
}
