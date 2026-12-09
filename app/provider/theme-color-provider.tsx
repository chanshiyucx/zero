'use client'

import { useTheme } from 'next-themes'
import { useEffect } from 'react'
import { themeColors } from '@/lib/constants/theme'

/**
 * The theme-color metas from the layout follow the system scheme, so a theme
 * picked by hand would leave the browser chrome in the other color. Browsers
 * take the first theme-color meta that matches, so put one ahead of them for
 * the resolved theme. Next rewrites its own metas on navigation, but leaves
 * this one alone
 */
export default function ThemeColorProvider() {
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    if (resolvedTheme !== 'light' && resolvedTheme !== 'dark') return

    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = themeColors[resolvedTheme]
    document.head.prepend(meta)

    return () => meta.remove()
  }, [resolvedTheme])

  return null
}
