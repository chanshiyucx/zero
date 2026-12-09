import type { IconProps } from '@mingcute/react'
import { GithubFilled } from '@mingcute/react/core-filled/github'
import { PaperFilled } from '@mingcute/react/core-filled/paper'
import { RSSFilled } from '@mingcute/react/core-filled/rss'
import { SocialXFilled } from '@mingcute/react/core-filled/social-x'
import type { ComponentType } from 'react'
import { siteConfig } from '@/lib/constants/config'
import { ThemeSwitcher } from './theme-switcher'

type SocialLink = {
  href: string
  icon: ComponentType<IconProps>
  label: string
}

const socialLinks: SocialLink[] = [
  { href: '/feed', icon: RSSFilled, label: 'RSS Feed' },
  {
    href: siteConfig.links.cv,
    icon: PaperFilled,
    label: 'CV',
  },
  {
    href: siteConfig.links.twitter,
    icon: SocialXFilled,
    label: 'X',
  },
  {
    href: siteConfig.links.github,
    icon: GithubFilled,
    label: 'GitHub',
  },
]

export function Nav() {
  return (
    <div className="flex gap-3">
      <ThemeSwitcher />

      {socialLinks.map(({ href, icon: Icon, label }) => (
        <a
          key={label}
          href={href}
          aria-label={label}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-subtle text-muted transition-colors duration-300"
        >
          <Icon size={18} />
        </a>
      ))}
    </div>
  )
}
