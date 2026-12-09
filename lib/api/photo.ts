import { cacheLife } from 'next/cache'
import { z } from 'zod'
import { env } from '@/env'
import { fetchData } from './fetch'

const photoAssetSchema = z.object({
  url: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})

const photoManifestSchema = z.object({
  photos: z.array(
    z.object({
      title: z.string().min(1),
      takenAt: z.iso.datetime({ offset: true }),
      original: photoAssetSchema,
      thumbnail: photoAssetSchema,
    }),
  ),
})

type PhotoManifest = z.infer<typeof photoManifestSchema>
type ManifestPhoto = PhotoManifest['photos'][number]

export type WallStamp = {
  /** Postmark city, e.g. "MALTA" */
  city: string
  /** Postmark date, e.g. "10 · 2026" */
  date: string
}

export type WallPhoto = {
  title: string
  /** Where and when, e.g. "Malta · Oct 2026" */
  caption: string
  /** The postmark of the trip it was taken on */
  stamp: WallStamp
  /** Its own page in the gallery */
  galleryUrl: string
  thumbnailSrc: string
  originalSrc: string
  /** Original size in px, so the enlarged photo keeps its shape */
  width: number
  height: number
  orientation: 'landscape' | 'portrait'
}

export type PhotoWall = {
  photos: WallPhoto[]
  /** Postmarks of the latest trips, pinned on the wall itself */
  stamps: WallStamp[]
  galleryUrl: string
}

type Trip = {
  location: string
  year: string
  month: number
  photos: ManifestPhoto[]
}

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
})

const formatMonth = (month: number) =>
  monthFormatter.format(Date.UTC(2000, month - 1))

const photoManifestUrl = new URL(env.PHOTO_MANIFEST_URL)
const galleryUrl = env.GALLERY_URL

/** Every photo has a page in the gallery named after it, e.g. `/photos/DSC09074` */
const getGalleryPhotoUrl = (title: string) =>
  new URL(`photos/${encodeURIComponent(title)}`, galleryUrl).toString()

/**
 * The gallery page of a photo hosted next to the manifest, e.g.
 * `https://cloud.shiyu.me/public/gallery/20261008-Malta/DSC09074.avif` →
 * `/photos/DSC09074`; a photo's name in the manifest is its file name
 */
export const getGalleryUrlForImage = (src: string) => {
  try {
    const url = new URL(src)
    if (url.host !== photoManifestUrl.host) return undefined
    const name = url.pathname
      .split('/')
      .pop()
      ?.replace(/\.[^.]+$/, '')
    return name ? getGalleryPhotoUrl(decodeURIComponent(name)) : undefined
  } catch {
    return undefined
  }
}

const resolveAssetUrl = (assetUrl: string) =>
  new URL(assetUrl, photoManifestUrl).toString()

/** Folder names look like `20261008-Malta` or `20251231-NeuschwansteinCastle` */
const TRIP_FOLDER = /^(\d{4})(\d{2})\d{2}-(.+)$/

const getTripFolder = (assetUrl: string) => assetUrl.split('/')[1] ?? ''

/** Splits run-together words: "NeuschwansteinCastle" → "Neuschwanstein Castle" */
const humanize = (name: string) =>
  name.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').trim()

async function getPhotoManifest(): Promise<PhotoManifest> {
  'use cache'
  cacheLife('hours')

  const json = await fetchData<unknown>(env.PHOTO_MANIFEST_URL, {
    headers: {
      Accept: 'application/json',
    },
  })

  return photoManifestSchema.parse(json)
}

/** Groups the manifest by trip folder, newest trip first */
const groupByTrip = (photos: ManifestPhoto[]): Trip[] => {
  const trips = new Map<string, Trip>()

  for (const photo of photos) {
    const folder = getTripFolder(photo.original.url)
    const match = TRIP_FOLDER.exec(folder)
    if (!match) continue

    const [, year, month, name] = match
    const trip = trips.get(folder) ?? {
      location: humanize(name!),
      year: year!,
      month: Number(month),
      photos: [],
    }
    trip.photos.push(photo)
    trips.set(folder, trip)
  }

  return [...trips.values()].reverse()
}

const toStamp = (trip: Trip): WallStamp => ({
  city: trip.location.split(' ')[0]!.toUpperCase(),
  date: `${String(trip.month).padStart(2, '0')} · ${trip.year}`,
})

/**
 * Takes the middle shot of each trip, newest trip first, so the wall shows
 * many places rather than one afternoon; goes round again when there are
 * fewer trips than photos wanted
 */
const pickPhotos = (trips: Trip[], count: number) => {
  const picks: { trip: Trip; photo: ManifestPhoto }[] = []
  const used = new Set<ManifestPhoto>()

  for (let round = 0; picks.length < count; round++) {
    let added = false

    for (const trip of trips) {
      if (picks.length === count) break
      const { photos } = trip
      const index = (Math.floor(photos.length / 2) + round) % photos.length
      const photo = photos[index]!
      if (round >= photos.length || used.has(photo)) continue

      used.add(photo)
      picks.push({ trip, photo })
      added = true
    }

    if (!added) break
  }

  return picks
}

export async function getPhotoWall(
  photoCount = 9,
  stampCount = 3,
): Promise<PhotoWall> {
  try {
    const manifest = await getPhotoManifest()
    const trips = groupByTrip(manifest.photos)

    const photos = pickPhotos(trips, photoCount).map(({ trip, photo }) => ({
      title: photo.title,
      caption: `${trip.location} · ${formatMonth(trip.month)} ${trip.year}`,
      stamp: toStamp(trip),
      galleryUrl: getGalleryPhotoUrl(photo.title),
      thumbnailSrc: resolveAssetUrl(photo.thumbnail.url),
      originalSrc: resolveAssetUrl(photo.original.url),
      width: photo.original.width,
      height: photo.original.height,
      orientation:
        photo.thumbnail.height > photo.thumbnail.width
          ? ('portrait' as const)
          : ('landscape' as const),
    }))

    const stamps = trips.slice(0, stampCount).map(toStamp)

    return { photos, stamps, galleryUrl }
  } catch (error) {
    console.error('Failed to load photo manifest', error)
    return { photos: [], stamps: [], galleryUrl }
  }
}
