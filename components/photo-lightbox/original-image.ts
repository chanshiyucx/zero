'use client'

import { useEffect, useState } from 'react'

export type LoadProgress = {
  loaded: number
  total: number
}

const CACHE_LIMIT = 9
/** Original url → object url of its downloaded bytes, oldest first */
const cache = new Map<string, string>()

const getCached = (url: string) => {
  const objectUrl = cache.get(url)
  if (!objectUrl) return null

  // Refreshes its place so the least recently viewed is dropped first
  cache.delete(url)
  cache.set(url, objectUrl)
  return objectUrl
}

const setCached = (url: string, objectUrl: string) => {
  const previous = cache.get(url)
  if (previous && previous !== objectUrl) URL.revokeObjectURL(previous)

  cache.delete(url)
  cache.set(url, objectUrl)

  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.entries().next().value
    if (!oldest) return

    const [oldestUrl, oldestObjectUrl] = oldest
    cache.delete(oldestUrl)
    URL.revokeObjectURL(oldestObjectUrl)
  }
}

/** Downloads an image as a stream, so how far it got can be shown */
async function download(
  url: string,
  signal: AbortSignal,
  onProgress: (progress: LoadProgress) => void,
): Promise<string> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
  if (!response.body) throw new Error('ReadableStream not supported')

  const total = Number(response.headers.get('content-length')) || 0
  onProgress({ loaded: 0, total })

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let loaded = 0
  let lastUpdate = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    chunks.push(value)
    loaded += value.length
    const now = Date.now()
    if (now - lastUpdate > 100) {
      onProgress({ loaded, total })
      lastUpdate = now
    }
  }

  onProgress({ loaded, total })
  return URL.createObjectURL(new Blob(chunks as BlobPart[]))
}

/**
 * Fetches the full-size image behind a thumbnail, keeping the last few in
 * memory so reopening one is instant
 */
export function useOriginalImage(url: string | undefined) {
  const [objectUrl, setObjectUrl] = useState<string | null>(() =>
    url ? getCached(url) : null,
  )
  const [progress, setProgress] = useState<LoadProgress | null>(null)

  useEffect(() => {
    if (!url || objectUrl) return

    const controller = new AbortController()
    download(url, controller.signal, setProgress)
      .then((loadedUrl) => {
        setCached(url, loadedUrl)
        setObjectUrl(loadedUrl)
      })
      .catch(() => {
        // The thumbnail stays on screen when the original can't be fetched
      })
      .finally(() => {
        if (!controller.signal.aborted) setProgress(null)
      })

    return () => controller.abort()
  }, [url, objectUrl])

  return { objectUrl, progress }
}
