import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { Suspense } from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-be-vietnam-pro',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'MarketHub',
  description: 'Nền tảng thương mại điện tử đa người bán',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="mx-auto w-full max-w-page flex-1 px-4 pt-4 pb-8 md:px-6 md:pt-6 md:pb-12 xl:px-0">{children}</main>
        {/* Footer đọc usePathname → Suspense (cacheComponents) */}
        <Suspense>
          <Footer />
        </Suspense>
      </body>
    </html>
  );
}
