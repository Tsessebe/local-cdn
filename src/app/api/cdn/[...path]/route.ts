// src/app/api/cdn/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UPLOADS_DIR, getMimeType } from '@/lib/files';
import fs from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathParts } = await params;
  const relativePath = pathParts.join('/');
  const fullPath = path.join(UPLOADS_DIR, relativePath);

  try {
    const buffer = await fs.readFile(fullPath);
    const mimeType = getMimeType(relativePath);

    // Track downloads in background (don't await)
    prisma.file
      .updateMany({
        where: { path: relativePath },
        data: { downloads: { increment: 1 } },
      })
      .catch(() => {});

    const headers = new Headers();
    headers.set('Content-Type', mimeType);
    headers.set('Content-Length', buffer.length.toString());
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('X-Content-Type-Options', 'nosniff');

    // ICO files need special handling for Dashy
    if (mimeType === 'image/x-icon' || relativePath.endsWith('.ico')) {
      headers.set('Content-Type', 'image/x-icon');
    }

    return new NextResponse(buffer, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }
}
