// src/app/api/favicon/route.ts
// Convenience endpoint for Dashy: /api/favicon?name=github.com
// Returns the first favicon matching the search, or redirects to it
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UPLOADS_DIR, getMimeType } from '@/lib/files';
import fs from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get('name');
  const id = searchParams.get('id');

  try {
    let file = null;

    if (id) {
      file = await prisma.file.findUnique({ where: { id } });
    } else if (name) {
      // Search favicons by original name containing the search term
      file = await prisma.file.findFirst({
        where: {
          category: 'FAVICON',
          OR: [
            { originalName: { contains: name } },
            { tags: { contains: name } },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    if (!file) {
      // Return a transparent 1x1 PNG as fallback
      const fallback = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        'base64'
      );
      return new NextResponse(fallback, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=3600',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    const fullPath = path.join(UPLOADS_DIR, file.path);
    const buffer = await fs.readFile(fullPath);
    const mimeType = getMimeType(file.path);

    // Track download
    prisma.file
      .update({ where: { id: file.id }, data: { downloads: { increment: 1 } } })
      .catch(() => {});

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('Favicon serve error:', error);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
