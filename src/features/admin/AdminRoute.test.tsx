import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { RolesContext, type RolesState } from '@/features/auth/roles-context';
import i18n from '@/i18n';
import { AdminRoute } from './AdminRoute';

function renderWith(state: Pick<RolesState, 'status' | 'roles'>) {
  const router = createMemoryRouter(
    [{ element: <AdminRoute />, children: [{ path: '/admin', element: <p>admin page</p> }] }],
    { initialEntries: ['/admin'] },
  );
  render(
    <RolesContext.Provider value={{ ...state, reload: () => {} }}>
      <RouterProvider router={router} />
    </RolesContext.Provider>,
  );
}

describe('AdminRoute', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });
  it.each([[[]], [['moderator' as const]]])('blocks roles %o', (roles) => {
    renderWith({ status: 'ready', roles });
    expect(screen.queryByText('admin page')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
  it('shows nothing private while roles load', () => {
    renderWith({ status: 'loading', roles: [] });
    expect(screen.queryByText('admin page')).not.toBeInTheDocument();
  });
  it('admits admins', () => {
    renderWith({ status: 'ready', roles: ['admin'] });
    expect(screen.getByText('admin page')).toBeInTheDocument();
  });
});
