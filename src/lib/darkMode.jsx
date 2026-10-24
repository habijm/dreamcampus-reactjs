import { createContext, useContext, useEffect, useState } from 'react'

const DarkModeContext = createContext()

const ADMIN_DARK_MODE_KEY = 'admin_dark_mode'

export function DarkModeProvider({ children }) {
  const [isDark, setIsDark] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(ADMIN_DARK_MODE_KEY)
    if (stored !== null) {
      setIsDark(JSON.parse(stored))
    }
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    
    localStorage.setItem(ADMIN_DARK_MODE_KEY, JSON.stringify(isDark))
    
    if (isDark) {
      document.documentElement.classList.add('admin-dark')
    } else {
      document.documentElement.classList.remove('admin-dark')
    }
  }, [isDark, mounted])

  const toggle = () => setIsDark(!isDark)

  return (
    <DarkModeContext.Provider value={{ isDark, toggle }}>
      {children}
    </DarkModeContext.Provider>
  )
}

export function useDarkMode() {
  const context = useContext(DarkModeContext)
  if (!context) {
    throw new Error('useDarkMode harus digunakan di dalam DarkModeProvider')
  }
  return context
}