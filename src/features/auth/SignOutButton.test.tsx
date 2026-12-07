import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/toast';
import i18n from '@/i18n';
import { SignOutButton } from './SignOutButton';

const signOut = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ requireSupabase: () => ({ auth: { signOut } }) }));

describe('SignOutButton', () => {
  beforeEach(async () => {
    signOut.mockReset().mockResolvedValue({ error: null });
    await i18n.changeLanguage('en');
    render(
      <ToastProvider>
        <SignOutButton />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  });

  it('does nothing when cancelled', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('signs out after confirmation', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalledOnce();
    expect((await screen.findAllByText('You have signed out.')).length).toBeGreaterThan(0);
  });
});
