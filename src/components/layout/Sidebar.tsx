'use client';
// src/components/layout/Sidebar.tsx
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Upload,
  Images,
  Star,
  FileText,
  Settings,
  Server,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'Upload', icon: Upload },
  { href: '/files', label: 'All Files', icon: Images },
  { href: '/files?category=FAVICON', label: 'Favicons', icon: Star },
  { href: '/files?category=IMAGE', label: 'Images', icon: Images },
  { href: '/files?category=DOCUMENT', label: 'Documents', icon: FileText },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
      <aside className="w-56 shrink-0 flex flex-col bg-zinc-900 border-r border-zinc-800 min-h-screen">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md overflow-hidden shrink-0">
              <Image
                  src="/icon.png"
                  alt="LocalCDN logo"
                  width={28}
                  height={28}
                  className="w-full h-full object-contain"
                  priority
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-100 leading-none">LocalCDN</p>
              <p className="text-[10px] text-zinc-500 mt-0.5 font-mono-custom">self-hosted</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive =
                href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(href.split('?')[0]) && href.split('?')[0] !== '/';

            return (
                <Link
                    key={href}
                    href={href}
                    className={cn(
                        'flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150 group',
                        isActive
                            ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 border border-transparent'
                    )}
                >
                  <Icon
                      className={cn(
                          'w-4 h-4 shrink-0',
                          isActive ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'
                      )}
                  />
                  {label}
                </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-zinc-800">
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <Server className="w-3 h-3" />
            <span className="font-mono-custom">v1.0.0</span>
          </div>
        </div>
      </aside>
  );
}
