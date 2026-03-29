// src/app/api/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mapToCDNFile, getBaseUrlFromRequest } from '@/lib/files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const [allFiles, recentRaw] = await Promise.all([
      prisma.file.findMany({ select: { size: true, downloads: true, category: true } }),
      prisma.file.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
    ]);

    const totalFiles = allFiles.length;
    const totalSize = allFiles.reduce((acc, f) => acc + f.size, 0);
    const totalDownloads = allFiles.reduce((acc, f) => acc + f.downloads, 0);

    const byCategory: Record<string, number> = {
      IMAGE: 0,
      FAVICON: 0,
      DOCUMENT: 0,
      FONT: 0,
      OTHER: 0,
    };
    for (const f of allFiles) {
      byCategory[f.category] = (byCategory[f.category] ?? 0) + 1;
    }

    const baseUrl = getBaseUrlFromRequest(req);

    return NextResponse.json({
      totalFiles,
      totalSize,
      totalDownloads,
      byCategory,
      recentFiles: recentRaw.map((f) => mapToCDNFile(f, baseUrl)),
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Failed to get stats' }, { status: 500 });
  }
}
