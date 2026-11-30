import { notFound } from 'next/navigation';
import { isLocale } from '@/content/types';
import { getDictionary } from '@/lib/i18n';
import { HomePage } from '@/components/HomePage';
import { getEcosystemKpi } from '@/lib/kpi/rainmakers-os';

/** Static page, regenerated in the background at most every 6 hours (ecosystem figures from RAINMAKERS OS). */
export const dynamic = 'force-static';
export const revalidate = 21600;

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const kpi = await getEcosystemKpi();
  return <HomePage dict={getDictionary(locale)} locale={locale} kpi={kpi} />;
}
