'use client';
// src/components/ui/UploadZone.tsx
import { useCallback, useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Loader2, FileImage, FilePlus } from 'lucide-react';
import { cn, formatBytes } from '@/lib/utils';
import { toast } from 'sonner';
import type { CDNFile } from '@/types';

interface UploadZoneProps {
  onUploadComplete?: (files: CDNFile[]) => void;
  className?: string;
}

interface QueuedFile {
  file: File;
  status: 'pending' | 'uploading' | 'done' | 'error';
  result?: CDNFile;
  error?: string;
  progress: number;
}

export function UploadZone({ onUploadComplete, className }: UploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [tags, setTags] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files);
    setQueue((prev) => [
      ...prev,
      ...arr.map((f) => ({ file: f, status: 'pending' as const, progress: 0 })),
    ]);
  }, []);

  const onDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        addFiles(e.dataTransfer.files);
      },
      [addFiles]
  );

  const uploadAll = async () => {
    const pending = queue.filter((q) => q.status === 'pending');
    if (pending.length === 0) return;

    const uploaded: CDNFile[] = [];

    for (const item of pending) {
      setQueue((prev) =>
          prev.map((q) => (q.file === item.file ? { ...q, status: 'uploading', progress: 30 } : q))
      );

      try {
        const formData = new FormData();
        formData.append('files', item.file);
        if (tags) formData.append('tags', tags);

        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();

        if (data.success && data.file) {
          uploaded.push(data.file);
          setQueue((prev) =>
              prev.map((q) =>
                  q.file === item.file ? { ...q, status: 'done', progress: 100, result: data.file } : q
              )
          );
        } else {
          setQueue((prev) =>
              prev.map((q) =>
                  q.file === item.file
                      ? { ...q, status: 'error', progress: 0, error: data.error ?? 'Upload failed' }
                      : q
              )
          );
        }
      } catch {
        setQueue((prev) =>
            prev.map((q) =>
                q.file === item.file ? { ...q, status: 'error', progress: 0, error: 'Network error' } : q
            )
        );
      }
    }

    if (uploaded.length > 0) {
      toast.success(`${uploaded.length} file${uploaded.length > 1 ? 's' : ''} uploaded`);
      onUploadComplete?.(uploaded);
    }
  };

  const remove = (file: File) =>
      setQueue((prev) => prev.filter((q) => q.file !== file));

  const clearDone = () => {
    setQueue((prev) => prev.filter((q) => q.status !== 'done'));
    setTags('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const hasPending = queue.some((q) => q.status === 'pending');

  return (
      <div className={cn('space-y-4', className)}>
        {/* Drop area */}
        <div
            onDrop={onDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onClick={() => inputRef.current?.click()}
            className={cn(
                'relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200',
                dragging
                    ? 'border-indigo-500 bg-indigo-500/5 scale-[1.01]'
                    : 'border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/40 bg-zinc-900/50'
            )}
        >
          <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && addFiles(e.target.files)}
          />
          <div className="flex flex-col items-center gap-3">
            <div className={cn(
                'w-12 h-12 rounded-xl flex items-center justify-center transition-colors',
                dragging ? 'bg-indigo-600/30' : 'bg-zinc-800'
            )}>
              <Upload className={cn('w-6 h-6', dragging ? 'text-indigo-400' : 'text-zinc-500')} />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-300">
                {dragging ? 'Drop files here' : 'Drag & drop or click to browse'}
              </p>
              <p className="text-xs text-zinc-600 mt-1">
                Images, favicons, fonts, documents — any static asset
              </p>
            </div>
          </div>
        </div>

        {/* Tags input */}
        {queue.length > 0 && (
            <div>
              <label className="block text-xs text-zinc-500 mb-1.5 font-mono-custom">
                TAGS (optional, comma-separated)
              </label>
              <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="dashy, favicon, network..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-colors font-mono-custom"
              />
            </div>
        )}

        {/* Queue */}
        {queue.length > 0 && (
            <div className="space-y-2">
              {queue.map((item, idx) => (
                  <div
                      key={idx}
                      className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 animate-fade-up"
                  >
                    <FileImage className="w-4 h-4 text-zinc-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-zinc-300 truncate font-mono-custom">{item.file.name}</p>
                      <p className="text-[10px] text-zinc-600">{formatBytes(item.file.size)}</p>
                      {item.status === 'uploading' && (
                          <div className="mt-1 h-1 bg-zinc-800 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full shimmer w-2/3" />
                          </div>
                      )}
                      {item.status === 'error' && (
                          <p className="text-[10px] text-red-400 mt-0.5">{item.error}</p>
                      )}
                      {item.status === 'done' && item.result && (
                          <p className="text-[10px] text-emerald-400 mt-0.5 font-mono-custom truncate">
                            {item.result.url}
                          </p>
                      )}
                    </div>
                    <div className="shrink-0">
                      {item.status === 'pending' && (
                          <button onClick={() => remove(item.file)} className="text-zinc-600 hover:text-zinc-400">
                            <X className="w-3.5 h-3.5" />
                          </button>
                      )}
                      {item.status === 'uploading' && (
                          <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                      )}
                      {item.status === 'done' && (
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      {item.status === 'error' && (
                          <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                      )}
                    </div>
                  </div>
              ))}
            </div>
        )}

        {/* Actions */}
        {queue.length > 0 && (
            <div className="flex gap-2">
              {hasPending && (
                  <button
                      onClick={uploadAll}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    <FilePlus className="w-4 h-4" />
                    Upload {queue.filter((q) => q.status === 'pending').length} file
                    {queue.filter((q) => q.status === 'pending').length !== 1 ? 's' : ''}
                  </button>
              )}
              <button
                  onClick={clearDone}
                  className="px-4 py-2 text-zinc-500 hover:text-zinc-300 text-sm rounded-lg transition-colors border border-zinc-800 hover:border-zinc-600"
              >
                Clear done
              </button>
            </div>
        )}
      </div>
  );
}
