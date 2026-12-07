import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Service } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { STATUSES, type ServiceStatus } from '@/features/govservices/logic';
import { formatDate, localized } from '@/lib/localize';
import { cn } from '@/lib/utils';
import { listAdminServices } from './api';
import { StatusBadge } from './StatusBadge';

type Filter = ServiceStatus | 'all';

export function AdminServicesPage() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const requested = params.get('status');
  const filter: Filter = STATUSES.find((s) => s === requested) ?? 'all';
  const filters: Filter[] = ['all', ...STATUSES];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('adminServices.title')}</h1>
        <Button asChild><Link to="/admin/services/new"><Plus aria-hidden="true" className="size-4" />{t('adminServices.new')}</Link></Button>
      </div>
      <p className="text-muted">{t('adminServices.intro')}</p>

      <nav aria-label={t('adminServices.filterLabel')}>
        <ul className="flex flex-wrap gap-2">
          {filters.map((value) => (
            <li key={value}>
              <Link
                to={value === 'all' ? '/admin/services' : `/admin/services?status=${value}`}
                aria-current={value === filter ? 'true' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
                  value === filter ? 'border-teal bg-teal text-card' : 'border-border bg-card text-fg hover:border-teal',
                )}
              >
                {value === 'all' ? t('adminServices.allStatuses') : t(`adminServices.status.${value}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <AsyncContent<Service[]>
        cacheKey={`admin-services-${filter}`}
        load={() => listAdminServices(filter)}
        isEmpty={(list) => list.length === 0}
        emptyText={t('adminServices.empty')}
      >
        {(services) => (
          <ul className="space-y-3">
            {services.map((service) => (
              <li key={service.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 break-words">
                    <h2 className="font-semibold">
                      <Link to={`/admin/services/${service.id}`} className="underline-offset-4 hover:underline">{localized(service, 'name', i18n.language)}</Link>
                    </h2>
                    <p className="text-sm text-muted">{t('adminServices.updated', { date: formatDate(service.updated_at, i18n.language) })}</p>
                  </div>
                  <StatusBadge status={service.status as ServiceStatus} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </AsyncContent>
    </div>
  );
}
