// src/app/layout.tsx
import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
    title: 'LocalCDN — Self-hosted Asset Server',
    description: 'A fast, self-hosted CDN for your local network. Perfect for Dashy favicons and static assets.',
    icons: {
        icon: '/icon.png',
        shortcut: '/icon.png',
        apple: '/icon.png',
    },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className="dark">
        <head>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link
                href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@300;400;500;600&family=Geist:wght@300;400;500;600;700&display=swap"
                rel="stylesheet"
            />
        </head>
        <body className="bg-zinc-950 text-zinc-100 antialiased font-geist min-h-screen">
        {children}
        <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
                style: {
                    background: '#18181b',
                    border: '1px solid #27272a',
                    color: '#f4f4f5',
                    fontFamily: 'Geist Mono, monospace',
                    fontSize: '13px',
                },
            }}
        />
        </body>
        </html>
    );
}
