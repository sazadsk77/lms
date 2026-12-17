import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '@/app/providers/ThemeProvider';
import { STUDENT_THEMES } from '@/features/student/themes/studentThemeTokens';

function ThemeTestHarness() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="pref">{theme}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <button type="button" onClick={() => setTheme('light')}>
        Set Light
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        Set Dark
      </button>
      <button type="button" onClick={() => setTheme('system')}>
        Set System
      </button>
    </div>
  );
}

describe('UI-THEME-003: Global Light, Dark & System Theme System', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('switches immediately between light, dark, and system modes and persists preference', () => {
    let listener: ((e: MediaQueryListEvent) => void) | null = null;
    let matchesDark = false;

    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        get matches() {
          return matchesDark;
        },
        addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
          listener = cb;
        },
        removeEventListener: vi.fn(),
      })),
    );

    render(
      <ThemeProvider>
        <ThemeTestHarness />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('pref')).toHaveTextContent('system');
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Set Dark' }));
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('lms-v3-theme')).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: 'Set Light' }));
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('lms-v3-theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'Set System' }));
    matchesDark = true;
    act(() => {
      if (listener) {
        (listener as (e: MediaQueryListEvent) => void)({ matches: true } as MediaQueryListEvent);
      }
    });
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('provides compatible light and dark styling across all 5 student themes and neutral fallback', () => {
    for (const [id, tokens] of Object.entries(STUDENT_THEMES)) {
      expect(tokens.pageBgClass.length).toBeGreaterThan(0);
      expect(tokens.cardSurfaceClass.length).toBeGreaterThan(0);
      if (id !== 'neutral') {
        expect(tokens.pageBgClass).toContain('dark:');
        expect(tokens.cardSurfaceClass).toContain('dark:');
        expect(tokens.bannerGradientClass).toContain('dark:');
      }
    }
  });
});
