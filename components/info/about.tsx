import { WaveHandRegular } from '@mingcute/react/core-regular/wave-hand'
import { Logo } from '@/components/logo'
import { TransitionLink } from '@/components/transition-link'
import { env } from '@/env'
import { WorldClock } from './world-clock'

export function About() {
  return (
    <div data-slide-auto className="prose prose-rosepine w-full max-w-none">
      <div className="flex flex-row items-end gap-6 max-md:flex-col max-md:items-start max-md:gap-0">
        <div className="max-md:self-center">
          <Logo />
        </div>

        <div>
          <h2 className="text-subtle text-xs">
            Full-Stack Developer / Budding Photographer
          </h2>

          <p className="mb-0">
            <WaveHandRegular size={18} className="mr-1 inline" />
            <span>Ciao, I&apos;m Shiyu. A curious soul with big dreams.</span>
          </p>
        </div>
      </div>

      <p>
        Living in Munich, Germany. It is currently <WorldClock /> here.
        Somewhere between code and quiet, finding moments of stillness in a
        noisy world.
      </p>

      {/* The home page's way into each section, so the sections below need
          no headings of their own */}
      <p>
        <i>Seize the day, gather ye rosebuds while ye may. </i> Daydreams settle
        into{' '}
        <TransitionLink href="/musing" className="link">
          musings
        </TransitionLink>
        , travels unfold as{' '}
        <TransitionLink href="/journal" className="link">
          journals
        </TransitionLink>
        , and fleeting light lingers in a{' '}
        <a
          href={env.GALLERY_URL}
          target="_blank"
          rel="noreferrer"
          className="link"
        >
          gallery
        </a>
        .
      </p>
    </div>
  )
}
