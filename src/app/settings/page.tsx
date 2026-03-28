'use client';
// src/app/settings/page.tsx
import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Save, Loader2, CheckCircle, Server, HardDrive, Globe } from 'lucide-react';
import { toast } from 'sonner';

interface SettingsForm {
  maxUploadSizeMb: number;
  cdnBaseUrl: string;
}

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsForm>({ maxUploadSizeMb: 50, cdnBaseUrl: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        setForm({
          maxUploadSizeMb: data.maxUploadSizeMb ?? 50,
          cdnBaseUrl: data.cdnBaseUrl ?? '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Settings saved');
      } else {
        toast.error('Failed to save');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-zinc-950 bg-grid">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10 px-8 py-4">
          <h1 className="text-base font-semibold text-zinc-100">Settings</h1>
          <p className="text-xs text-zinc-500 mt-0.5">Configure your CDN instance</p>
        </div>

        <div className="px-8 py-6 max-w-xl space-y-5">
          {loading ? (
            <div className="flex items-center gap-2 text-zinc-600 text-sm py-8">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading settings...
            </div>
          ) : (
            <>
              {/* Max upload size */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <HardDrive className="w-4 h-4 text-zinc-500" />
                  <h2 className="text-sm font-medium text-zinc-300">Upload Limits</h2>
                </div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono-custom">
                  MAX UPLOAD SIZE (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={2048}
                  value={form.maxUploadSizeMb}
                  onChange={(e) => setForm((f) => ({ ...f, maxUploadSizeMb: Number(e.target.value) }))}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500 transition-colors font-mono-custom"
                />
                <p className="text-xs text-zinc-600 mt-2">
                  Files larger than this will be rejected on upload.
                </p>
              </div>

              {/* CDN Base URL */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Globe className="w-4 h-4 text-zinc-500" />
                  <h2 className="text-sm font-medium text-zinc-300">CDN Base URL</h2>
                </div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono-custom">
                  PUBLIC BASE URL (optional)
                </label>
                <input
                  type="text"
                  value={form.cdnBaseUrl}
                  onChange={(e) => setForm((f) => ({ ...f, cdnBaseUrl: e.target.value }))}
                  placeholder="http://192.168.1.100:3000"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors font-mono-custom"
                />
                <p className="text-xs text-zinc-600 mt-2">
                  Used to generate absolute URLs for Dashy and other clients. Leave blank to use relative URLs.
                </p>
              </div>

              {/* API Info */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Server className="w-4 h-4 text-zinc-500" />
                  <h2 className="text-sm font-medium text-zinc-300">API Endpoints</h2>
                </div>
                <div className="space-y-2 font-mono-custom text-xs">
                  {[
                    { method: 'GET', path: '/api/cdn/[...path]', desc: 'Serve a file' },
                    { method: 'GET', path: '/api/favicon?name=<tag>', desc: 'Get favicon by tag' },
                    { method: 'POST', path: '/api/upload', desc: 'Upload files (multipart)' },
                    { method: 'GET', path: '/api/files', desc: 'List files (paginated)' },
                    { method: 'DELETE', path: '/api/files/:id', desc: 'Delete a file' },
                    { method: 'GET', path: '/api/stats', desc: 'Usage statistics' },
                    { method: 'GET', path: '/api/health', desc: 'Health check' },
                  ].map(({ method, path, desc }) => (
                    <div key={path} className="flex items-center gap-3">
                      <span
                        className={`w-12 text-center py-0.5 rounded text-[10px] font-bold ${
                          method === 'GET'
                            ? 'bg-sky-900/50 text-sky-400'
                            : method === 'POST'
                            ? 'bg-emerald-900/50 text-emerald-400'
                            : 'bg-red-900/50 text-red-400'
                        }`}
                      >
                        {method}
                      </span>
                      <span className="text-zinc-400">{path}</span>
                      <span className="text-zinc-600 ml-auto text-right">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={save}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Settings
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
