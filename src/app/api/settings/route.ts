// src/app/api/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    let settings = await prisma.settings.findFirst();
    if (!settings) {
      settings = await prisma.settings.create({
        data: { id: 1, maxUploadSizeMb: 50, allowedTypes: 'image/*', cdnBaseUrl: '' },
      });
    }
    return NextResponse.json({
      maxUploadSizeMb: settings.maxUploadSizeMb,
      allowedTypes: settings.allowedTypes.split(',').filter(Boolean),
      cdnBaseUrl: settings.cdnBaseUrl,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get settings' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { maxUploadSizeMb, allowedTypes, cdnBaseUrl } = body;

    const settings = await prisma.settings.upsert({
      where: { id: 1 },
      update: {
        ...(maxUploadSizeMb !== undefined && { maxUploadSizeMb: Number(maxUploadSizeMb) }),
        ...(allowedTypes !== undefined && {
          allowedTypes: Array.isArray(allowedTypes) ? allowedTypes.join(',') : allowedTypes,
        }),
        ...(cdnBaseUrl !== undefined && { cdnBaseUrl }),
      },
      create: {
        id: 1,
        maxUploadSizeMb: maxUploadSizeMb ?? 50,
        allowedTypes: Array.isArray(allowedTypes) ? allowedTypes.join(',') : allowedTypes ?? 'image/*',
        cdnBaseUrl: cdnBaseUrl ?? '',
      },
    });

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
