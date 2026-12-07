import { KeyRound, Link2, MonitorSmartphone, QrCode, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/card';

const tips: { id: string; icon: LucideIcon }[] = [
  { id: 'otp', icon: KeyRound },
  { id: 'upi', icon: QrCode },
  { id: 'links', icon: Link2 },
  { id: 'screen', icon: MonitorSmartphone },
];

export function SafetyTips() {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tips.map(({ id, icon: Icon }) => (
        <li key={id}>
          <Card className="h-full p-4">
            <Icon aria-hidden="true" className="mb-3 size-6 text-teal" />
            <h3 className="font-semibold">{t(`safety.tips.${id}.title`)}</h3>
            <p className="mt-1 text-sm text-muted">{t(`safety.tips.${id}.body`)}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
