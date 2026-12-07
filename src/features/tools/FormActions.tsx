import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export function FormActions({ onReset }: { onReset: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-2">
      <Button type="submit" className="flex-1">{t('tools.calculate')}</Button>
      <Button variant="outline" onClick={onReset}>{t('tools.reset')}</Button>
    </div>
  );
}
