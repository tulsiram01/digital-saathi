import { useTranslation } from 'react-i18next';
import { Notice } from '@/components/common/states';

/** Always shown on government content: Digital Saathi is a guide, not a government portal. */
export function OfficialNotice() {
  const { t } = useTranslation();
  return <Notice tone="info">{t('gov.notice')}</Notice>;
}
