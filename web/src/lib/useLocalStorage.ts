'use client'

import { useCallback, useEffect, useState } from 'react'

/** localStorage에 저장되는 상태. SSR 불일치 피하려고 마운트 후에 읽는다. */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) setValue(JSON.parse(raw))
    } catch {}
  }, [key])
  const set = useCallback(
    (update: (prev: T) => T) =>
      setValue((prev) => {
        const next = update(prev)
        localStorage.setItem(key, JSON.stringify(next))
        return next
      }),
    [key]
  )
  return [value, set] as const
}
