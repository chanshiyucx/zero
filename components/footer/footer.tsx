import { cacheLife } from 'next/cache'
import Image from 'next/image'
import { Nav } from './nav'

/** Cached a day at a time, so the copyright rolls over without a deploy */
async function getCurrentYear() {
  'use cache'
  cacheLife('days')
  return new Date().getFullYear()
}

export async function Footer() {
  const year = await getCurrentYear()

  return (
    <footer className="mt-auto mb-6 flex items-center justify-between gap-1 text-sm">
      <div className="flex items-center gap-1">
        <Image src="/icon.svg" alt="Shiyu" width={14} height={14} />
        <p>
          Shiyu
          <span className="ml-1 inline-block translate-y-0.5">&copy; </span>
          2016-{year}
        </p>
      </div>

      <Nav />
    </footer>
  )
}
