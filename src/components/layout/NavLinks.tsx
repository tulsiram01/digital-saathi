import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import type { NavItem } from '@/lib/navigation';
import { cn } from '@/lib/utils';

type Props = { items: NavItem[]; className?: string; linkClassName?: string; onNavigate?: () => void };

export function NavLinks({ items, className, linkClassName, onNavigate }: Props) {
  const { t } = useTranslation();
  return (
    <ul className={className}>
      {items.map(({ to, labelKey }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center rounded-lg px-3 text-sm font-medium',
                linkClassName,
                isActive ? 'bg-teal-soft text-teal' : 'text-muted hover:bg-surface hover:text-fg',
              )
            }
          >
            {t(labelKey)}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
