import { Calculator, LayoutGrid, Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '@/components/common/PageHeading';
import { Section } from '@/components/common/Section';
import { fetchAnnouncements, fetchCategories } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { AnnouncementList, CategoryGrid, LinkCard } from '@/features/content/cards';
import { EmergencyPanel } from '@/features/emergency/EmergencyPanel';
import { CategoryServices } from '@/features/pages/CategoryContent';
import { SafetyTips } from '@/features/safety/SafetyTips';
import { SearchBox } from '@/features/search/SearchBox';
import { CalculatorGrid } from '@/features/tools/CalculatorGrid';

const quickLinks = [
  { to: '/emergency', icon: Phone, key: 'emergency' },
  { to: '/tools', icon: Calculator, key: 'tools' },
  { to: '/services', icon: LayoutGrid, key: 'services' },
  { to: '/digital-safety', icon: ShieldCheck, key: 'safety' },
] as const;

const previews = [
  { title: 'home.government', to: '/government', category: 'government' },
  { title: 'home.students', to: '/students', category: 'education' },
  { title: 'home.farmers', to: '/farmers', category: 'farmers' },
] as const;

export function HomePage() {
  const { t } = useTranslation();
  useDocumentTitle(t('app.name'));
  return (
    <div className="space-y-12">
      <section className="relative rounded-3xl bg-brand px-4 py-10 text-center text-white sm:px-10 sm:py-16">
        {/* Decorative glow, clipped separately so search suggestions can overflow the hero. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute -top-24 -right-16 size-72 rounded-full bg-teal/40 blur-3xl" />
          <div className="absolute -bottom-28 -left-16 size-72 rounded-full bg-sky-500/30 blur-3xl" />
        </div>
        <div className="relative">
          <p className="text-sm font-semibold tracking-wide text-on-brand-muted">{t('app.name')} · {t('app.subtitle')}</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-3xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">{t('app.tagline')}</h1>
          <div className="mx-auto mt-8 max-w-2xl"><SearchBox /></div>
        </div>
      </section>

      <Section title={t('home.quick')}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map(({ to, icon, key }) => (
            <li key={to}><LinkCard to={to} icon={icon} title={t(`home.quickLinks.${key}.title`)} body={t(`home.quickLinks.${key}.body`)} /></li>
          ))}
        </ul>
      </Section>

      <Section title={t('home.categories')} link={{ to: '/services', label: t('content.viewAll') }}>
        <AsyncContent cacheKey="categories" load={fetchCategories} isEmpty={(d) => d.length === 0} emptyText={t('content.noCategories')}>
          {(categories) => <CategoryGrid categories={categories} />}
        </AsyncContent>
      </Section>

      <Section title={t('home.calculators')} link={{ to: '/tools', label: t('content.viewAll') }}>
        <CalculatorGrid />
      </Section>

      {previews.map((preview) => (
        <Section key={preview.to} title={t(preview.title)} link={{ to: preview.to, label: t('content.viewAll') }}>
          <CategoryServices category={preview.category} limit={3} />
        </Section>
      ))}

      <Section title={t('safety.title')} intro={t('safety.intro')} link={{ to: '/digital-safety', label: t('content.viewAll') }}>
        <SafetyTips />
      </Section>

      <Section title={t('emergency.title')} link={{ to: '/emergency', label: t('content.viewAll') }}>
        <EmergencyPanel />
      </Section>

      <Section title={t('home.announcements')}>
        <AsyncContent cacheKey="announcements" load={() => fetchAnnouncements()} isEmpty={(d) => d.length === 0} emptyText={t('content.noAnnouncements')}>
          {(items) => <AnnouncementList announcements={items} />}
        </AsyncContent>
      </Section>
    </div>
  );
}
