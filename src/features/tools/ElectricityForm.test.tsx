import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/toast';
import i18n from '@/i18n';
import { ElectricityForm } from './ElectricityForm';

describe('ElectricityForm', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('starts without rates, estimates from typed rates, copies and resets', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(
      <ToastProvider>
        <ElectricityForm title="Bill" />
      </ToastProvider>,
    );
    expect(screen.getByLabelText('Slab 1 rate (₹ per unit)')).toHaveValue('');
    await user.type(screen.getByLabelText('Units consumed'), '10');
    await user.type(screen.getByLabelText('Slab 1 rate (₹ per unit)'), '2');
    await user.click(screen.getByRole('button', { name: 'Calculate' }));
    expect(await screen.findByText('Estimated total')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy result' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Estimated total: ₹20.00'));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByLabelText('Units consumed')).toHaveValue('');
    expect(screen.queryByText('Estimated total')).not.toBeInTheDocument();
  });
});
