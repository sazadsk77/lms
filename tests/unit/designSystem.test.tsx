import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { ThemeProvider, useTheme } from '@/app/providers/ThemeProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { FormField } from '@/components/ui/Form';
import { PasswordInput } from '@/components/ui/Input';
import { LoginPage } from '@/features/auth/LoginPage';
import { PortalShell } from '@/layouts/PortalShell';

function ThemeProbe() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-state">{`${theme}:${resolvedTheme}`}</span>
      <button type="button" onClick={() => setTheme('dark')}>
        Set Dark
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        Set Light
      </button>
    </div>
  );
}

describe('Phase 03 Design System components', () => {
  it('supports Button variants, disabled state, and IconButton accessible label', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <div>
        <Button variant="destructive" disabled onClick={onClick}>
          Delete
        </Button>
        <IconButton
          aria-label="Open settings"
          icon={<Settings className="h-4 w-4" aria-hidden="true" />}
        />
      </div>,
    );

    const disabledBtn = screen.getByRole('button', { name: 'Delete' });
    expect(disabledBtn).toBeDisabled();
    await user.click(disabledBtn);
    expect(onClick).not.toHaveBeenCalled();

    expect(screen.getByRole('button', { name: 'Open settings' })).toBeInTheDocument();
  });

  it('renders FormField error alert and links input invalid state', () => {
    render(
      <FormField label="School Name" htmlFor="school-name" required error="School name is required">
        <input id="school-name" aria-invalid="true" />
      </FormField>,
    );

    expect(screen.getByText('School Name')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('School name is required');
  });

  it('toggles PasswordInput visibility and aria-pressed state', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" defaultValue="Pass123" />);

    const input = screen.getByLabelText('Password') as HTMLInputElement;
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(input.type).toBe('password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);
    expect(input.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('manages Dialog focus and closes on Escape key', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Dialog open onClose={onClose} title="Confirm Dialog">
        <p>Dialog content</p>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Confirm Dialog' });
    await waitFor(() => expect(dialog).toHaveFocus());

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('persists and applies Light and Dark themes via ThemeProvider', async () => {
    const user = userEvent.setup();
    window.localStorage.removeItem('lms-v3-theme');

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Set Dark' }));
    expect(screen.getByTestId('theme-state')).toHaveTextContent('dark:dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('lms-v3-theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Set Light' }));
    expect(screen.getByTestId('theme-state')).toHaveTextContent('light:light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('renders PortalShell navigation controls and supports sidebar collapse + mobile drawer', async () => {
    const user = userEvent.setup();
    render(
      <AppProviders>
        <MemoryRouter>
          <PortalShell portalName="School Admin Portal" role="admin" pageTitle="Overview">
            <div>Portal body</div>
          </PortalShell>
        </MemoryRouter>
      </AppProviders>,
    );

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    await user.click(collapseBtn);
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();

    const mobileOpenBtn = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(mobileOpenBtn);
    expect(screen.getByRole('button', { name: 'Close navigation menu' })).toBeInTheDocument();
  });

  it('renders accessible LoginPage controls with required-field validation', async () => {
    const user = userEvent.setup();
    render(
      <AppProviders>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.getByLabelText(/admission id or mobile number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(
      await screen.findByText(/admission id or mobile number is required/i),
    ).toBeInTheDocument();
  });
});
