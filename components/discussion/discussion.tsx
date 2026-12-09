'use client'

import { HeartFilled } from '@mingcute/react/core-filled/heart'
import { Chat3Regular } from '@mingcute/react/core-regular/chat-3'
import { HeartRegular } from '@mingcute/react/core-regular/heart'
import { RightRegular } from '@mingcute/react/core-regular/right'
import { useRef } from 'react'
import useSWR from 'swr'
import { useIsMounted } from '@/hooks/use-is-mounted'
import { useLoading } from '@/hooks/use-loading'
import { useLocalStorage } from '@/hooks/use-local-storage'
import type { Discussion as DiscussionType } from '@/lib/api/github'
import { cn } from '@/lib/utils/style'

type DiscussionProps = {
  label: string
  title: string
  simple?: boolean
}

const LocalDiscussionKey = 'discussion'
const LIKE_COUNT_PATTERN = /^like:\s*(\d+)$/i

const fetcher = async (url: string): Promise<DiscussionType | null> => {
  try {
    const res = await fetch(url, {
      cache: 'no-store',
    })
    if (!res.ok) return null

    return (await res.json()) as DiscussionType
  } catch {
    return null
  }
}

const extractLikeCount = (body?: string): number => {
  if (!body) return 0
  const match = LIKE_COUNT_PATTERN.exec(body.trim())
  const count = match?.[1]
  return count ? parseInt(count, 10) : 0
}

export function Discussion({ label, title, simple }: DiscussionProps) {
  const actionLockRef = useRef(false)
  const hydrated = useIsMounted()
  const [delay, reset] = useLoading(1000)
  const [localData, setLocalData] = useLocalStorage<Record<string, number>>(
    LocalDiscussionKey,
    {},
  )
  const localDiscussionKey = `${label}:${title}`
  const discussionKey =
    title && label
      ? `/api/discussions?${new URLSearchParams({ title, label }).toString()}`
      : null

  const { data: discussion, mutate } = useSWR<DiscussionType | null>(
    discussionKey,
    fetcher,
    {
      revalidateOnFocus: false,
    },
  )

  const isLiked = hydrated
    ? Boolean(localData[localDiscussionKey] ?? localData[title])
    : false
  const like = extractLikeCount(discussion?.body)
  const comments = discussion?.comments ?? 0

  const resolveDiscussion = async () => {
    if (discussion !== undefined) return discussion
    return mutate()
  }

  const submitDiscussionAction = async ({
    method,
    body,
    discussionId,
  }: {
    method: 'POST' | 'PUT'
    body: string
    discussionId?: string
  }) => {
    if (actionLockRef.current || (method === 'PUT' && !discussionId)) {
      return null
    }

    actionLockRef.current = true
    reset()

    try {
      const payload =
        method === 'POST'
          ? { title, label, body }
          : { discussionId, title, label, body }

      const response = await fetch('/api/discussions', {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as unknown
        console.error(
          `Failed to ${method === 'POST' ? 'create' : 'update'} discussion:`,
          error,
        )
        return null
      }

      const data = (await response.json()) as DiscussionType
      if (data?.id) {
        await mutate(data, false)
      }

      return data
    } catch (error) {
      console.error(
        `Failed to ${method === 'POST' ? 'create' : 'update'} discussion:`,
        error,
      )
      return null
    } finally {
      await delay()
      actionLockRef.current = false
    }
  }

  const handleDiscuss = async () => {
    const currentDiscussion = await resolveDiscussion()

    if (!currentDiscussion) {
      const createdDiscussion = await submitDiscussionAction({
        method: 'POST',
        body: 'like: 0',
      })
      if (createdDiscussion) {
        window.open(createdDiscussion.html_url, '_blank', 'noopener,noreferrer')
      }
      return
    }

    window.open(currentDiscussion.html_url, '_blank', 'noopener,noreferrer')
  }

  const handleLike = async () => {
    if (isLiked) return

    const currentDiscussion = await resolveDiscussion()
    const currentLikeCount = extractLikeCount(currentDiscussion?.body)
    const method = currentDiscussion ? 'PUT' : 'POST'
    const body = `like: ${currentLikeCount + 1}`

    const updatedDiscussion = await submitDiscussionAction({
      method,
      body,
      discussionId: currentDiscussion?.node_id,
    })

    if (updatedDiscussion) {
      setLocalData((prev) => ({ ...prev, [localDiscussionKey]: 1 }))
    }
  }

  if (simple) {
    return (
      <div className="text-muted flex items-center gap-3">
        <button
          type="button"
          onClick={() => void handleLike()}
          className={cn(
            'flex w-10 appearance-none items-center justify-start',
            !isLiked && 'cursor-pointer',
          )}
        >
          {isLiked ? (
            <HeartFilled size={16} color="var(--color-rose)" />
          ) : (
            <HeartRegular size={16} />
          )}
          <span className="text-sm">({like})</span>
        </button>

        <button
          type="button"
          onClick={() => void handleDiscuss()}
          className="flex w-10 cursor-pointer appearance-none items-center justify-start"
        >
          <Chat3Regular size={16} />
          <span className="text-sm">({comments})</span>
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="text-muted flex items-center gap-1">
        <RightRegular size="1em" className="text-sm" />
        <span className="mr-2">{isLiked ? 'Thanks!' : 'Like this post?'}</span>
        <button
          type="button"
          onClick={() => void handleLike()}
          className={cn(
            'appearance-none font-bold underline decoration-current/40 underline-offset-2',
            !isLiked && 'hover:text-rose cursor-pointer',
          )}
        >
          {isLiked ? 'Liked' : 'Sure'}. {like > 0 ? `(${like})` : ''}
        </button>
      </div>
      <div className="text-muted flex items-center gap-1">
        <RightRegular size="1em" className="text-sm" />
        Comment on
        <button
          type="button"
          onClick={() => void handleDiscuss()}
          className="hover:text-rose mx-0.5 cursor-pointer appearance-none font-bold underline decoration-current/40 underline-offset-2"
        >
          discussion. {comments > 0 ? `(${comments})` : ''}
        </button>
      </div>
    </div>
  )
}
