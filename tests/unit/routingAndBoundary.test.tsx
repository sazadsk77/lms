import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { AppProviders } from '@/app/providers/AppProviders';
import { ErrorBoundary } from '@/app/providers/ErrorBoundary';
import { AppRoutes } from '@/app/router/routes';

function ThrowingChild(): null {
  throw new Error('Simulated render crash');
}

describe('Routing, ErrorBoundary & fail-closed guards', () => {
  it('renders the application login route by default', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /sign in to lms v3/i })).toBeInTheDocument();
  });

  it('fails closed on protected routes when unauthenticated', () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/superadmin/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByRole('heading', { name: /sign in to lms v3/i })).toBeInTheDocument();
  });

  it('redirects mismatched roles to /unauthorized', () => {
    render(
      <AppProviders
        authOverride={{ isAuthenticated: true, role: 'student', userId: 7, schoolId: 1 }}
      >
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });

  it('redirects recognized unsupported parent role to /unsupported-role', () => {
    render(
      <AppProviders
        authOverride={{ isAuthenticated: true, role: 'parent', userId: 3, schoolId: 1 }}
      >
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByRole('heading', { name: /portal not available/i })).toBeInTheDocument();
  });

  it('renders global ErrorBoundary fallback on unexpected render error', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Simulated render crash');
    consoleSpy.mockRestore();
  });
});
