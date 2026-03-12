'use client'

import { useEffect } from 'react'

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.body.classList.add('no-transition')
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.remove('no-transition')
      })
    })
  }, [])

  return <>{children}</>
}
