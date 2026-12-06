import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchUserRole, hasPermission, isValidRole, ROLES } from '@/lib/rbac'
import { getSafeErrorMessage } from '@/lib/security'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    let isMounted = true

    async function syncSession(session) {
      const currentRequestId = ++requestIdRef.current
      const sessionUser = session?.user ?? null

      if (!sessionUser) {
        if (isMounted && currentRequestId === requestIdRef.current) {
          setUser(null)
          setRole(null)
          setLoading(false)
        }
        return
      }

      if (isMounted && currentRequestId === requestIdRef.current) {
        setUser(sessionUser)
        setLoading(true)
      }

      const resolvedRole = await fetchUserRole(sessionUser.id)

      if (isMounted && currentRequestId === requestIdRef.current) {
        setRole(resolvedRole)
        setLoading(false)
      }
    }

    async function getInitialSession() {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          if (isMounted) setError(getSafeErrorMessage(sessionError, 'Gagal memeriksa sesi login.'))
        }

        await syncSession(session)
      } catch (err) {
        if (isMounted) {
          setError(getSafeErrorMessage(err, 'Gagal memeriksa sesi login.'))
          setUser(null)
          setRole(null)
          setLoading(false)
        }
      }
    }

    getInitialSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        syncSession(session)
      }
    )

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  async function signOut() {
    const { error: signOutError } = await supabase.auth.signOut()
    if (!signOutError) {
      setUser(null)
      setRole(null)
    }
    return { error: signOutError }
  }

  const value = {
    user,
    role,
    loading,
    error,
    isAdmin: role === ROLES.ADMIN,
    isEditor: role === ROLES.EDITOR || role === ROLES.ADMIN,
    isViewer: isValidRole(role),
    hasPermission: (permission) => hasPermission(role, permission),
    signOut,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export function RequirePermission({ permission, children, fallback = null }) {
  const { hasPermission } = useAuth()

  if (!hasPermission(permission)) {
    return fallback
  }

  return children
}
