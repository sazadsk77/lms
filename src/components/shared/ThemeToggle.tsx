import { Monitor, Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/Button';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/DropdownMenu';
import { useTheme } from '@/app/providers/ThemeProvider';

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <DropdownMenu
      trigger={
        <IconButton
          variant="outline"
          aria-label={`Switch theme (current: ${theme})`}
          icon={
            resolvedTheme === 'dark' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )
          }
        />
      }
    >
      <DropdownMenuItem onClick={() => setTheme('light')}>
        <Sun className="h-4 w-4" aria-hidden="true" />
        <span>Light {theme === 'light' ? '✓' : ''}</span>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme('dark')}>
        <Moon className="h-4 w-4" aria-hidden="true" />
        <span>Dark {theme === 'dark' ? '✓' : ''}</span>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme('system')}>
        <Monitor className="h-4 w-4" aria-hidden="true" />
        <span>System {theme === 'system' ? '✓' : ''}</span>
      </DropdownMenuItem>
    </DropdownMenu>
  );
}
