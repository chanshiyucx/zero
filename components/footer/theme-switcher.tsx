'use client'

import { MoonStarsFilled } from '@mingcute/react/core-filled/moon-stars'
import { SunFilled } from '@mingcute/react/core-filled/sun'
import { useIsMounted } from '@/hooks/use-is-mounted'
import { Theme, useThemeTransition } from '@/hooks/use-theme-transition'
import { cn } from '@/lib/utils/style'

function ThemeButton() {
  const { toggleTheme, resolvedTheme } = useThemeTransition()
  const isLight = resolvedTheme === Theme.Light
  const Icon = isLight ? SunFilled : MoonStarsFilled

  return (
    <button
      onClick={toggleTheme}
      aria-label="Switch theme"
      className={cn(
        'hover:text-subtle text-muted cursor-pointer transition-colors duration-300',
        isLight && 'animate-duration-20000 animate-spin',
      )}
    >
      <Icon size={18} />
    </button>
  )
}

export function ThemeSwitcher() {
  const mounted = useIsMounted()
  return <div className="flex w-5">{mounted && <ThemeButton />}</div>
}
