import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import { AuthContext, type AuthState } from './context';
import { ProtectedRoute } from './ProtectedRoute';

function renderAt(state: AuthState) {
  const router = createMemoryRouter(
    [
      { path: '/sign-in', element: <p>sign-in page</p> },
      { element: <ProtectedRoute />, children: [{ path: '/profile', element: <p>private page</p> }] },
    ],
    { initialEntries: ['/profile'] },
  );
  render(<AuthContext.Provider value={state}><RouterProvider router={router} /></AuthContext.Provider>);
  return router;
}

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors and remembers the destination', async () => {
    const router = renderAt({ status: 'anonymous', user: null });
    expect(await screen.findByText('sign-in page')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?from=%2Fprofile');
  });
  it('shows private content when signed in', () => {
    renderAt({ status: 'authenticated', user: { id: 'u1' } } as AuthState);
    expect(screen.getByText('private page')).toBeInTheDocument();
  });
});
