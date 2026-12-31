import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

type StoredScheme = 'light' | 'dark' | null

function getSystemIsDark(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function readStoredScheme(): StoredScheme {
  try {
    const val = localStorage.getItem('color-scheme')
    return val === 'light' || val === 'dark' ? val : null
  } catch {
    return null
  }
}

function applyScheme(stored: StoredScheme, systemIsDark: boolean): void {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.setAttribute('content', stored ?? 'light dark')
  }
  const resolvedDark = stored ? stored === 'dark' : systemIsDark
  document.documentElement.classList.toggle('dark', resolvedDark)
  const themeMeta = document.querySelector('meta[name="theme-color"]')
  if (themeMeta) {
    themeMeta.setAttribute('content', resolvedDark ? '#171717' : '#ffffff')
  }
}

export function ThemeToggle() {
  const [stored, setStored] = useState<StoredScheme>(() => readStoredScheme())
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemIsDark())

  const isDark = stored ? stored === 'dark' : systemDark

  useEffect(() => {
    applyScheme(stored, systemDark)
  }, [stored, systemDark])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onMediaChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        setStored(readStoredScheme())
      }
    }

    media.addEventListener('change', onMediaChange)
    window.addEventListener('storage', onStorage)
    return () => {
      media.removeEventListener('change', onMediaChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const handleToggle = () => {
    const target: 'light' | 'dark' = isDark ? 'light' : 'dark'
    const matchesSystem = (target === 'dark') === systemDark

    try {
      if (matchesSystem) {
        localStorage.removeItem('color-scheme')
        setStored(null)
      } else {
        localStorage.setItem('color-scheme', target)
        setStored(target)
      }
    } catch {
      setStored(matchesSystem ? null : target)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleToggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="size-10 sm:size-9"
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  )
}
