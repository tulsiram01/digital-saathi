import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { RolesContext, type RolesState } from '@/features/auth/roles-context';
import i18n from '@/i18n';
import { StaffRoute } from './StaffRoute';

function renderWith(state: Pick<RolesState, 'status' | 'roles'>) {
  const router = createMemoryRouter(
    [{ element: <StaffRoute />, children: [{ path: '/admin/services', element: <p>staff page</p> }] }],
    { initialEntries: ['/admin/services'] },
  );
  render(
    <RolesContext.Provider value={{ ...state, reload: () => {} }}>
      <RouterProvider router={router} />
    </RolesContext.Provider>,
  );
}

describe('StaffRoute', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });
  it('blocks users without a staff role', () => {
    renderWith({ status: 'ready', roles: [] });
    expect(screen.queryByText('staff page')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
  it('shows nothing private while roles load', () => {
    renderWith({ status: 'loading', roles: [] });
    expect(screen.queryByText('staff page')).not.toBeInTheDocument();
  });
  it.each([['admin' as const], ['moderator' as const]])('admits %s', (role) => {
    renderWith({ status: 'ready', roles: [role] });
    expect(screen.getByText('staff page')).toBeInTheDocument();
  });
});
