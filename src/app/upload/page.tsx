'use client';
// src/app/upload/page.tsx
import { Sidebar } from '@/components/layout/Sidebar';
import { UploadZone } from '@/components/ui/UploadZone';

export default function UploadPage() {
  return (
    <div className="flex min-h-screen bg-zinc-950 bg-grid">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10 px-8 py-4">
          <h1 className="text-base font-semibold text-zinc-100">Upload Files</h1>
          <p className="text-xs text-zinc-500 mt-0.5">Add assets to your CDN</p>
        </div>
        <div className="px-8 py-6 max-w-2xl">
          <UploadZone
            onUploadComplete={(files) => {
              console.log('Uploaded:', files);
            }}
          />

          {/* Tips */}
          <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-widest font-mono-custom">
              Tips
            </h2>
            <ul className="space-y-2">
              {[
                'ICO, PNG, SVG files are auto-categorized as favicons if named "favicon.*"',
                'Tag files with site names (e.g. "github, gitlab") for easy lookup via /api/favicon?name=',
                'Files are served with long-lived cache headers (1 year) for optimal performance',
                'Use the /api/favicon?name=<tag> endpoint in Dashy for a simple lookup',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs text-zinc-500">
                  <span className="text-indigo-500 shrink-0 mt-0.5">›</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
