import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { Roboto } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { isLocale, locales } from '@/content/types';
import { getDictionary } from '@/lib/i18n';
import { buildMetadata } from '@/lib/seo';
import { ReviewLoader } from '@/components/annotations/ReviewLoader';
import '../globals.css';

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
  display: 'swap',
  variable: '--font-roboto',
});

export const viewport: Viewport = {
  themeColor: '#0e2136',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

/**
 * true since 2026-11-30: with false, Next.js 15.5 answers 404 (NoFallbackError) for /it and /en after an on-demand
 * refresh of the ecosystem figures (POST /api/kpi/refresh → revalidateTag). /it and /en stay prerendered; any other
 * locale still gets the 404 page through notFound() below and in each page.
 */
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { ...buildMetadata(getDictionary(locale)), verification: { google: GOOGLE_SITE_VERIFICATION } };
}

/**
 * Google Search Console, property "https://www.rainmakers.it/" (URL prefix, HTML tag method), created by Charlotte on
 * 2026-12-21. Public by design (it is printed in every page head); removing it un-verifies the property.
 */
const GOOGLE_SITE_VERIFICATION = 'H_EbxgJPu35Vlv0KGajtQQ5L25w522ykgqKrMOBsiuI';

/**
 * Enables reveal animations before first paint, with a failsafe:
 * if the client bundle hasn't initialised within 4s, content is shown anyway.
 */
const revealBootstrap = `(function(d){d.classList.add('js');setTimeout(function(){if(!d.classList.contains('reveal-ready'))d.classList.remove('js')},4000)})(document.documentElement)`;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale} className={roboto.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: revealBootstrap }} />
      </head>
      <body>
        {children}
        <Analytics />
        {/* Internal annotation tool: renders nothing unless review mode is on (team sign-in required) */}
        <ReviewLoader />
      </body>
    </html>
  );
}
