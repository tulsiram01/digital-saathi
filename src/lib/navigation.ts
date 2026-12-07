export type NavItem = { to: string; labelKey: string };
type Status = 'loading' | 'anonymous' | 'authenticated' | 'unconfigured';

/** Public site sections. Only list routes that exist. */
export const PUBLIC_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.home' },
  { to: '/services', labelKey: 'nav.services' },
  { to: '/government', labelKey: 'nav.government' },
  { to: '/students', labelKey: 'nav.students' },
  { to: '/farmers', labelKey: 'nav.farmers' },
  { to: '/money', labelKey: 'nav.money' },
  { to: '/documents', labelKey: 'nav.documents' },
  { to: '/tools', labelKey: 'nav.tools' },
  { to: '/digital-safety', labelKey: 'nav.safety' },
  { to: '/emergency', labelKey: 'nav.emergency' },
  { to: '/local-help', labelKey: 'nav.localHelp' },
  { to: '/about', labelKey: 'nav.about' },
  { to: '/contact', labelKey: 'nav.contact' },
];

export function getAccountItems(status: Status, isAdmin = false, isModerator = false): NavItem[] {
  if (status === 'authenticated') {
    const items: NavItem[] = [{ to: '/dashboard', labelKey: 'nav.dashboard' }, { to: '/profile', labelKey: 'nav.profile' }, { to: '/notifications', labelKey: 'nav.notifications' }];
    if (isAdmin || isModerator) items.push({ to: '/admin/services', labelKey: 'nav.adminServices' });
    if (isAdmin) items.push({ to: '/admin', labelKey: 'nav.admin' }, { to: '/admin/farmers', labelKey: 'nav.adminFarmers' }, { to: '/admin/safety', labelKey: 'nav.adminSafety' }, { to: '/admin/emergency', labelKey: 'nav.adminEmergency' }, { to: '/admin/local-help', labelKey: 'nav.adminLocalHelp' });
    return items;
  }
  if (status === 'anonymous') {
    return [
      { to: '/sign-in', labelKey: 'nav.signIn' },
      { to: '/sign-up', labelKey: 'home.createAccount' },
    ];
  }
  return [];
}

/** Shortcuts for the bottom bar on small screens. */
export function getBottomItems(status: Status): NavItem[] {
  const base: NavItem[] = [
    { to: '/', labelKey: 'nav.home' },
    { to: '/services', labelKey: 'nav.services' },
    { to: '/emergency', labelKey: 'nav.emergency' },
  ];
  const account = getAccountItems(status)[0];
  return account ? [...base, account] : base;
}
