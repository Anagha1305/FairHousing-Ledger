import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

function readSavedTheme() {
  try {
    return window.localStorage.getItem('theme') === 'dark'
  } catch {
    return false
  }
}

export default function ThemeToggle() {
  const [dark, setDark] = useState(readSavedTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      window.localStorage.setItem('theme', dark ? 'dark' : 'light')
    } catch {
      // Keep the toggle usable when browser storage is disabled.
    }
  }, [dark])

  return (
    <button
      type="button"
      onClick={() => setDark(value => !value)}
      className="grid h-11 w-11 place-items-center rounded-full border border-emerald-900/15 bg-white text-emerald-950 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-emerald-100/20 dark:bg-slate-900 dark:text-emerald-100"
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
