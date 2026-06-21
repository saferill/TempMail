import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'TempMail Pro',
  description: 'Premium Disposable Email Utility',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${mono.variable} antialiased dark`}>
      <body className="bg-zinc-950 text-zinc-50 min-h-[100dvh] font-sans selection:bg-emerald-500/30 selection:text-emerald-200" suppressHydrationWarning>
        <div className="relative w-full min-h-[100dvh] flex flex-col bg-zinc-950">
           {children}
        </div>
      </body>
    </html>
  );
}
