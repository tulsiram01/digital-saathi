import { CalendarDays, CalendarRange, Calculator, Percent, ReceiptText, Ruler, Tag, Zap, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardGrid, LinkCard } from '@/features/content/cards';
import { TOOL_IDS, type ToolId } from './catalog';

const icons: Record<ToolId, LucideIcon> = {
  age: CalendarDays, emi: Calculator, gst: ReceiptText, electricity: Zap, percentage: Percent,
  'date-difference': CalendarRange, units: Ruler, discount: Tag,
};

export function CalculatorGrid({ ids = TOOL_IDS }: { ids?: readonly ToolId[] }) {
  const { t } = useTranslation();
  return (
    <CardGrid>
      {ids.map((id) => (
        <li key={id}>
          <LinkCard to={`/tools/${id}`} icon={icons[id]} title={t(`tools.${id}.title`)} body={t(`tools.${id}.body`)} />
        </li>
      ))}
    </CardGrid>
  );
}
