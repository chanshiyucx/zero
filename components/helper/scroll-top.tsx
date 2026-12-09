'use client'

import { ArrowsUpRegular } from '@mingcute/react/core-regular/arrows-up'
import { throttle } from 'es-toolkit'
import { useEffect, useRef, useState } from 'react'
import { TinyButton } from './tiny-button'

export function ScrollTop() {
  const [showBackTop, setShowBackTop] = useState(false)

  const backToTop = () => {
    window.scrollTo({ top: 0 })
  }

  const throttledHandler = useRef(
    throttle(() => {
      const { innerHeight, scrollY } = window
      setShowBackTop(scrollY > innerHeight / 5)
    }, 16),
  )

  useEffect(() => {
    const fn = throttledHandler.current
    fn()

    window.addEventListener('scroll', fn, { passive: true })
    window.addEventListener('resize', fn)

    return () => {
      fn.cancel()
      window.removeEventListener('scroll', fn)
      window.removeEventListener('resize', fn)
    }
  }, [])

  return (
    <TinyButton show={showBackTop} onClick={backToTop} label="Scroll to top">
      <ArrowsUpRegular size={18} />
    </TinyButton>
  )
}
