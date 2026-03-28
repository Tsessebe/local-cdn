'use client';
// src/components/ui/FileCard.tsx
import { useState } from 'react';
import {
  Copy,
  Trash2,
  Download,
  CheckCheck,
  FileText,
  FileImage,
  Star,
  File,
  ExternalLink,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { cn, formatBytes, copyToClipboard } from '@/lib/utils';
import type { CDNFile, FileCategory } from '@/types';

interface FileCardProps {
  file: CDNFile;
  onDelete?: (id: string) => void;
  onUpdate?: (file: CDNFile) => void;
  className?: string;
}

const categoryIcons: Record<FileCategory, React.ElementType> = {
  IMAGE: FileImage,
  FAVICON: Star,
  DOCUMENT: FileText,
  FONT: File,
  OTHER: File,
};

const categoryColors: Record<FileCategory, string> = {
  IMAGE: 'text-sky-400 bg-sky-400/10',
  FAVICON: 'text-amber-400 bg-amber-400/10',
  DOCUMENT: 'text-violet-400 bg-violet-400/10',
  FONT: 'text-rose-400 bg-rose-400/10',
  OTHER: 'text-zinc-400 bg-zinc-400/10',
};

export function FileCard({ file, onDelete, onUpdate, className }: FileCardProps) {
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isPreviewError, setIsPreviewError] = useState(false);

  // Local tags state so the card updates immediately after a save
  const [tags, setTags] = useState<string[]>(file.tags);
  const [editingTags, setEditingTags] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [savingTags, setSavingTags] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const Icon = categoryIcons[file.category];
  const colorClass = categoryColors[file.category];

  const isImage =
      file.mimeType.startsWith('image/') || file.category === 'FAVICON' || file.category === 'IMAGE';

  const handleCopy = async () => {
    await copyToClipboard(file.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${file.originalName}"?`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/files/${file.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) onDelete?.(file.id);
    } finally {
      setDeleting(false);
    }
  };

  const startEditingTags = () => {
    setSaveError(false);
    setTagInput(tags.join(', '));
    setEditingTags(true);
  };

  const cancelEditingTags = () => {
    setEditingTags(false);
    setTagInput('');
    setSaveError(false);
  };

  const saveTags = async () => {
    setSavingTags(true);
    setSaveError(false);

    const newTags = tagInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

    try {
      const res = await fetch(`/api/files/${file.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: newTags }),
      });
      const data = await res.json();

      if (data.file) {
        setTags(data.file.tags);
        onUpdate?.(data.file);
        setEditingTags(false);
        setTagInput('');
      } else {
        setSaveError(true);
      }
    } catch {
      setSaveError(true);
    } finally {
      setSavingTags(false);
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') saveTags();
    if (e.key === 'Escape') cancelEditingTags();
  };

  return (
      <div
          className={cn(
              'group bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-all duration-200 animate-fade-up',
              className
          )}
      >
        {/* Preview */}
        <div className="h-32 bg-zinc-950 flex items-center justify-center relative overflow-hidden border-b border-zinc-800">
          {isImage && !isPreviewError ? (
              <img
                  src={file.url}
                  alt={file.originalName}
                  className="max-h-full max-w-full object-contain p-3"
                  onError={() => setIsPreviewError(true)}
              />
          ) : (
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colorClass)}>
                <Icon className="w-5 h-5" />
              </div>
          )}
          {/* Overlay actions */}
          <div className="absolute inset-0 bg-zinc-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
                onClick={handleCopy}
                className="p-1.5 bg-zinc-800 rounded-md hover:bg-indigo-600 transition-colors"
                title="Copy URL"
            >
              {copied ? (
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                  <Copy className="w-3.5 h-3.5 text-zinc-300" />
              )}
            </button>
            <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 bg-zinc-800 rounded-md hover:bg-zinc-700 transition-colors"
                title="Open in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5 text-zinc-300" />
            </a>
            <button
                onClick={handleDelete}
                disabled={deleting}
                className="p-1.5 bg-zinc-800 rounded-md hover:bg-red-600/80 transition-colors disabled:opacity-50"
                title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5 text-zinc-300" />
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="p-3">
          <div className="flex items-start gap-2 mb-2">
            <div className={cn('w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5', colorClass)}>
              <Icon className="w-3 h-3" />
            </div>
            <p className="text-xs text-zinc-300 truncate font-mono-custom leading-tight" title={file.originalName}>
              {file.originalName}
            </p>
          </div>

          <div className="flex items-center justify-between text-[10px] text-zinc-600">
            <span>{formatBytes(file.size)}</span>
            <span className="flex items-center gap-1">
            <Download className="w-2.5 h-2.5" />
              {file.downloads}
          </span>
          </div>

          {/* URL bar */}
          <div
              className="mt-2 flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 cursor-pointer hover:border-indigo-500/50 transition-colors"
              onClick={handleCopy}
              title="Click to copy"
          >
            <p className="flex-1 text-[10px] text-zinc-500 truncate font-mono-custom">
              {file.url}
            </p>
            {copied ? (
                <CheckCheck className="w-3 h-3 text-emerald-400 shrink-0" />
            ) : (
                <Copy className="w-3 h-3 text-zinc-700 shrink-0" />
            )}
          </div>

          {/* Tags */}
          <div className="mt-2 min-h-[22px]">
            {editingTags ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <input
                        autoFocus
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleTagKeyDown}
                        placeholder="tag1, tag2, ..."
                        disabled={savingTags}
                        className={cn(
                            'flex-1 min-w-0 bg-zinc-950 border rounded px-2 py-0.5 text-[10px] text-zinc-200 placeholder-zinc-600 focus:outline-none font-mono-custom transition-colors disabled:opacity-50',
                            saveError
                                ? 'border-red-500/60 focus:border-red-500'
                                : 'border-indigo-500/50 focus:border-indigo-500'
                        )}
                    />
                    <button
                        onClick={saveTags}
                        disabled={savingTags}
                        className="p-0.5 text-emerald-400 hover:text-emerald-300 disabled:opacity-40 transition-colors shrink-0"
                        title="Save tags (Enter)"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                        onClick={cancelEditingTags}
                        disabled={savingTags}
                        className="p-0.5 text-zinc-500 hover:text-zinc-300 disabled:opacity-40 transition-colors shrink-0"
                        title="Cancel (Esc)"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {saveError && (
                      <p className="text-[9px] text-red-400 font-mono-custom">Failed to save — try again</p>
                  )}
                </div>
            ) : (
                <div className="flex items-start gap-1 group/tags">
                  <div className="flex flex-wrap gap-1 flex-1">
                    {tags.length > 0 ? (
                        tags.map((tag) => (
                            <span
                                key={tag}
                                className="px-1.5 py-0.5 bg-zinc-800 rounded text-[9px] text-zinc-500 font-mono-custom"
                            >
                      {tag}
                    </span>
                        ))
                    ) : (
                        <span className="text-[10px] text-zinc-700 font-mono-custom italic">
                    no tags
                  </span>
                    )}
                  </div>
                  <button
                      onClick={startEditingTags}
                      className="opacity-0 group-hover/tags:opacity-100 p-0.5 text-zinc-600 hover:text-indigo-400 transition-all shrink-0 mt-0.5"
                      title="Edit tags"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
            )}
          </div>
        </div>
      </div>
  );
}
