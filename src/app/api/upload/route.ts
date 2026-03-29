// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  detectCategory,
  generateFilename,
  saveFile,
  mapToCDNFile,
  ensureUploadsDir,
  getBaseUrlFromRequest,
} from '@/lib/files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await ensureUploadsDir();

    const baseUrl = getBaseUrlFromRequest(req);
    const formData = await req.formData();
    const files = formData.getAll('files') as File[];
    const tagsRaw = formData.get('tags') as string | null;
    const tags = tagsRaw ?? '';

    if (!files || files.length === 0) {
      return NextResponse.json({ success: false, error: 'No files provided' }, { status: 400 });
    }

    // Get settings for max size
    const settings = await prisma.settings.findFirst();
    const maxBytes = (settings?.maxUploadSizeMb ?? 50) * 1024 * 1024;

    const results = [];

    for (const file of files) {
      if (file.size > maxBytes) {
        results.push({ success: false, error: `File "${file.name}" exceeds max size` });
        continue;
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const mimeType = file.type || 'application/octet-stream';
      const category = detectCategory(mimeType, file.name);
      const filename = generateFilename(file.name);

      const relativePath = await saveFile(buffer, filename, category);

      const dbFile = await prisma.file.create({
        data: {
          filename,
          originalName: file.name,
          mimeType,
          size: file.size,
          path: relativePath,
          category,
          tags,
        },
      });

      results.push({ success: true, file: mapToCDNFile(dbFile, baseUrl) });
    }

    if (results.length === 1) {
      return NextResponse.json(results[0]);
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Upload failed' },
      { status: 500 }
    );
  }
}
