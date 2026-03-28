// src/components/ui/StatCard.tsx
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  sub?: string;
  accent?: 'indigo' | 'amber' | 'sky' | 'emerald';
  className?: string;
}

const accents = {
  indigo: 'text-indigo-400 bg-indigo-400/10 border-indigo-500/20',
  amber:  'text-amber-400  bg-amber-400/10  border-amber-500/20',
  sky:    'text-sky-400    bg-sky-400/10    border-sky-500/20',
  emerald:'text-emerald-400 bg-emerald-400/10 border-emerald-500/20',
};

export function StatCard({ label, value, icon: Icon, sub, accent = 'indigo', className }: StatCardProps) {
  return (
    <div
      className={cn(
        'bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-start gap-3',
        className
      )}
    >
      <div className={cn('w-9 h-9 rounded-lg border flex items-center justify-center shrink-0', accents[accent])}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono-custom">{label}</p>
        <p className="text-xl font-semibold text-zinc-100 mt-0.5 leading-none">{value}</p>
        {sub && <p className="text-xs text-zinc-600 mt-1">{sub}</p>}
      </div>
    </div>
  );
}
