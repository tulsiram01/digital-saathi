import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/toast';
import { AuthContext, type AuthState } from '@/features/auth/context';
import i18n from '@/i18n';
import { fetchProfile, saveProfile } from './api';
import { ProfilePage } from './ProfilePage';

vi.mock('./api', () => ({ fetchProfile: vi.fn(), saveProfile: vi.fn() }));

const auth = { status: 'authenticated', user: { id: 'u1' } } as AuthState;
const renderPage = () =>
  render(
    <ToastProvider>
      <AuthContext.Provider value={auth}>
        <ProfilePage />
      </AuthContext.Provider>
    </ToastProvider>,
  );

describe('ProfilePage', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    await i18n.changeLanguage('en');
  });

  it('shows an error and retries', async () => {
    vi.mocked(fetchProfile).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(null);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/do not have a profile yet/)).toBeInTheDocument();
  });

  it('validates, then creates a missing profile', async () => {
    vi.mocked(fetchProfile).mockResolvedValue(null);
    vi.mocked(saveProfile).mockResolvedValue({
      id: 'u1', full_name: 'Asha', phone: null, preferred_language: 'en',
      state: null, district: null, created_at: '', updated_at: '',
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Save profile' }));
    expect(await screen.findByText('Name must be 2 to 80 characters.')).toBeInTheDocument();
    expect(saveProfile).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha');
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect((await screen.findAllByText('Profile saved.')).length).toBeGreaterThan(0);
    expect(saveProfile).toHaveBeenCalledWith('u1', expect.objectContaining({ full_name: 'Asha' }), false);
  });
});
