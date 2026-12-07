import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SourceLine } from '@/features/content/cards';
import { Card } from '@/components/ui/card';
import { CHECKED_ON, HELPLINES, telHref } from './helplines';

export function CallLink({ phone }: { phone: string }) {
  const { t } = useTranslation();
  return (
    <a href={telHref(phone)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-4 text-lg font-bold text-on-primary">
      <Phone aria-hidden="true" className="size-5" />
      <span className="sr-only">{t('emergency.call')} </span>
      {phone}
    </a>
  );
}

export function EmergencyPanel() {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {Object.values(HELPLINES).map((line) => (
        <li key={line.number}>
          <Card className="flex h-full flex-col items-start gap-3 border-2 border-danger/40 p-4">
            <p className="font-semibold">{t(line.labelKey)}</p>
              <p className="text-sm">{t(line.number === "112" ? "emergency.nationwideHours" : line.number === "181" ? "emergency.womenHours" : "emergency.regionalHours")}</p>
            <CallLink phone={line.number} />
            <SourceLine url={line.sourceUrl} date={CHECKED_ON} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
