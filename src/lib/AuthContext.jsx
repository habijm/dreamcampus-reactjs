import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getRoleFromUser, hasPermission } from '@/lib/rbac'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isMounted = true

    async function getInitialSession() {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError) {
          console.error('Auth session error:', sessionError)
          setError(sessionError.message)
        }
        
        if (isMounted) {
          setUser(session?.user ?? null)
          setRole(getRoleFromUser(session?.user))
          setLoading(false)
        }
      } catch (err) {
        console.error('Failed to get session:', err)
        if (isMounted) {
          setError(err.message)
          setLoading(false)
        }
      }
    }

    getInitialSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (isMounted) {
          setUser(session?.user ?? null)
          setRole(getRoleFromUser(session?.user))
          setLoading(false)
        }
      }
    )

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  const value = {
    user,
    role,
    loading,
    error,
    isAdmin: role === 'admin',
    isEditor: role === 'editor' || role === 'admin',
    isViewer: role !== null,
    hasPermission: (permission) => hasPermission(role, permission),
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
