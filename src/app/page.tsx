// src/app/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatCard } from '@/components/ui/StatCard';
import { FileCard } from '@/components/ui/FileCard';
import { formatBytes } from '@/lib/utils';
import { prisma } from '@/lib/prisma';
import { mapToCDNFile } from '@/lib/files';
import {
  Files,
  HardDrive,
  Download,
  Star,
  ArrowRight,
  Upload,
  Zap,
} from 'lucide-react';
import type { StatsResponse } from '@/types';

/**
 * Derive the public base URL from the browser-facing request headers.
 * Works behind Portainer / reverse proxies that set x-forwarded-* headers.
 */
async function getBaseUrl(): Promise<string> {
  const h = await headers();
  const proto = h.get('x-forwarded-proto') ?? 'http';
  const host =
    h.get('x-forwarded-host') ??
    h.get('host') ??
    'localhost:3000';
  return `${proto}://${host}`;
}

/**
 * Query the DB directly — no internal HTTP hop — so the URLs embedded in
 * each CDNFile reflect the real browser-facing host, not localhost:3000.
 */
async function getStats(baseUrl: string): Promise<StatsResponse | null> {
  try {
    const [allFiles, recentRaw] = await Promise.all([
      prisma.file.findMany({
        select: { size: true, downloads: true, category: true },
      }),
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

    return {
      totalFiles,
      totalSize,
      totalDownloads,
      byCategory,
      recentFiles: recentRaw.map((f) => mapToCDNFile(f, baseUrl)),
    };
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const baseUrl = await getBaseUrl();
  const stats = await getStats(baseUrl);

  return (
    <div className="flex min-h-screen bg-zinc-950 bg-grid">
      <Sidebar />

      <main className="flex-1 overflow-auto">
        {/* Header */}
        <div className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-semibold text-zinc-100">Dashboard</h1>
              <p className="text-xs text-zinc-500 mt-0.5">Your local CDN overview</p>
            </div>
            <Link
              href="/upload"
              className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Files
            </Link>
          </div>
        </div>

        <div className="px-8 py-6 space-y-6">
          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Total Files"
              value={stats?.totalFiles ?? 0}
              icon={Files}
              accent="indigo"
            />
            <StatCard
              label="Storage Used"
              value={formatBytes(stats?.totalSize ?? 0)}
              icon={HardDrive}
              accent="sky"
            />
            <StatCard
              label="Total Downloads"
              value={stats?.totalDownloads ?? 0}
              icon={Download}
              accent="emerald"
            />
            <StatCard
              label="Favicons"
              value={stats?.byCategory?.FAVICON ?? 0}
              icon={Star}
              accent="amber"
              sub="Dashy-ready"
            />
          </div>

          {/* Category breakdown */}
          {stats && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-widest font-mono-custom mb-4">
                Files by Category
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Object.entries(stats.byCategory).map(([cat, count]) => (
                  <Link
                    key={cat}
                    href={`/files?category=${cat}`}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-center hover:border-zinc-600 transition-colors group"
                  >
                    <p className="text-lg font-semibold text-zinc-100">{count as number}</p>
                    <p className="text-[10px] text-zinc-600 mt-0.5 font-mono-custom group-hover:text-zinc-400 transition-colors">
                      {cat}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Quick start for Dashy */}
          <div className="bg-zinc-900 border border-indigo-500/20 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-indigo-600/20 rounded-lg flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-sm font-semibold text-zinc-100">Using with Dashy</h2>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  Upload your favicons here, then reference them in your Dashy config using the CDN URL.
                </p>
                <div className="mt-3 bg-zinc-950 rounded-lg p-3 font-mono-custom text-xs">
                  <p className="text-zinc-600"># dashy config.yml</p>
                  <p className="text-zinc-400 mt-1">
                    icon:{' '}
                    <span className="text-indigo-400">
                      {baseUrl}/api/cdn/favicons/&lt;filename&gt;.png
                    </span>
                  </p>
                  <p className="text-zinc-400 mt-1">
                    {'# or use the favicon search endpoint:'}
                  </p>
                  <p className="text-zinc-400">
                    icon:{' '}
                    <span className="text-indigo-400">
                      {baseUrl}/api/favicon?name=github
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent files */}
          {stats && stats.recentFiles.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-widest font-mono-custom">
                  Recent Uploads
                </h2>
                <Link
                  href="/files"
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {stats.recentFiles.map((file) => (
                  <FileCard key={file.id} file={file} />
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {stats?.totalFiles === 0 && (
            <div className="text-center py-16">
              <div className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Upload className="w-6 h-6 text-zinc-600" />
              </div>
              <h3 className="text-sm font-medium text-zinc-400">No files yet</h3>
              <p className="text-xs text-zinc-600 mt-1">Upload your first favicon or asset to get started</p>
              <Link
                href="/upload"
                className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-lg transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload Files
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
