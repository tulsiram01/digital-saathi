import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { SearchBox } from './SearchBox';

vi.mock('./api', async () => {
  const { searchPages } = await import('./logic');
  return { search: async (term: string) => ({ hits: searchPages(term), databaseFailed: false }) };
});

function setup() {
  const router = createMemoryRouter([
    { path: '/', element: <SearchBox /> },
    { path: '*', element: <p>destination</p> },
  ]);
  render(<RouterProvider router={router} />);
  return { router, box: screen.getByRole('combobox') };
}

describe('SearchBox', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('closes on Escape without erasing, then opens a suggestion with the keyboard', async () => {
    const { router, box } = setup();
    await userEvent.type(box, 'loan');
    await screen.findByRole('option');
    await userEvent.keyboard('{Escape}');
    expect(box).toHaveValue('loan');
    expect(box).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(router.state.location.pathname).toBe('/tools/emi');
  });

  it('validates short terms', async () => {
    const { router, box } = setup();
    await userEvent.type(box, 'a{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('at least 2 characters');
    expect(router.state.location.pathname).toBe('/');
  });
});
