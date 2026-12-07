import {
  Briefcase, Bus, GraduationCap, HeartPulse, IndianRupee, Landmark, LayoutGrid, Plug, ShieldCheck, Sprout,
  ArrowRight, ExternalLink, type LucideIcon,
} from 'lucide-react';
import { safeExternalUrl } from '@/lib/safe-url';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '@/components/ui/card';
import { formatDate, localized } from '@/lib/localize';
import type { Announcement, Article, Category, Service } from './api';

const categoryIcons: Record<string, LucideIcon> = {
  government: Landmark, education: GraduationCap, farmers: Sprout, health: HeartPulse, money: IndianRupee,
  jobs: Briefcase, utilities: Plug, transport: Bus, 'digital-safety': ShieldCheck,
};

/** A whole-card link used for categories, quick access and calculators. */
export function LinkCard({ to, icon: Icon, title, body }: { to: string; icon: LucideIcon; title: string; body?: string }) {
  return (
    <Link
      to={to}
      className="group flex h-full items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-teal-soft text-teal">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold break-words">{title}</span>
        {body && <span className="mt-1 block text-sm text-muted">{body}</span>}
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted group-hover:text-teal" />
    </Link>
  );
}

export function CardGrid({ children }: { children: ReactNode }) {
  return <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>;
}

export function CategoryGrid({ categories }: { categories: Category[] }) {
  const { i18n } = useTranslation();
  return (
    <CardGrid>
      {categories.map((category) => (
        <li key={category.id}>
          <LinkCard
            to={`/services?category=${category.slug}`}
            icon={categoryIcons[category.slug] ?? LayoutGrid}
            title={localized(category, 'name', i18n.language)}
          />
        </li>
      ))}
    </CardGrid>
  );
}

export function SourceLine({ url, date }: { url: string | null; date?: string | null }) {
  const { t, i18n } = useTranslation();
  if (!url || !safeExternalUrl(url)) return null;
  return (
    <p className="text-xs text-muted">
      <a href={url} target="_blank" rel="noopener noreferrer" className="underline">{t('content.source')}</a>
      {date && ` · ${t('content.verifiedOn', { date: formatDate(date, i18n.language) })}`}
    </p>
  );
}

export function ExternalAction({ href, children }: { href: string; children: ReactNode }) {
  const { t } = useTranslation();
  if (!safeExternalUrl(href)) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal underline">
      {children}
      <ExternalLink aria-hidden="true" className="size-4" />
      <span className="sr-only">({t('content.newTab')})</span>
    </a>
  );
}

export function ServiceList({ services }: { services: Service[] }) {
  const { i18n } = useTranslation();
  return (
    <CardGrid>
      {services.map((service) => (
        <li key={service.id}>
          <Card className="flex h-full flex-col gap-2 p-4">
            <h3 className="font-semibold">
              <Link to={`/services/${service.id}`} className="underline-offset-4 hover:underline">
                {localized(service, 'name', i18n.language)}
              </Link>
            </h3>
            <p className="line-clamp-3 text-sm text-muted">{localized(service, 'description', i18n.language)}</p>
            <div className="mt-auto"><SourceLine url={service.source_url} date={service.verified_at} /></div>
          </Card>
        </li>
      ))}
    </CardGrid>
  );
}

export function ArticleList({ articles }: { articles: Article[] }) {
  const { i18n } = useTranslation();
  return (
    <CardGrid>
      {articles.map((article) => (
        <li key={article.id}>
          <LinkCard to={`/articles/${article.slug}`} icon={LayoutGrid} title={localized(article, 'title', i18n.language)} />
        </li>
      ))}
    </CardGrid>
  );
}

export function AnnouncementList({ announcements }: { announcements: Announcement[] }) {
  const { i18n } = useTranslation();
  return (
    <ul className="space-y-3">
      {announcements.map((item) => (
        <li key={item.id}>
          <Card className="space-y-1 p-4">
            <p className="text-xs font-medium text-teal">
              <time dateTime={item.starts_at}>{formatDate(item.starts_at, i18n.language)}</time>
            </p>
            <h3 className="font-semibold">{localized(item, 'title', i18n.language)}</h3>
            <p className="text-sm whitespace-pre-line text-muted">{localized(item, 'body', i18n.language)}</p>
            <SourceLine url={item.source_url} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
