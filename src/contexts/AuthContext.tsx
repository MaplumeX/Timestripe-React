/**
 * 上下文：AuthContext
 * 职责：提供认证用户状态与登录/登出操作（Supabase）。
 * 架构要点：
 * - 状态来源：基于 Supabase Session 与 onAuthStateChange 订阅同步 user。
 * - 依赖隔离：通过 getSupabaseClient 延迟获取客户端，便于禁用/替换实现。
 * - 容错与加载：客户端缺失时短路，最小化加载态与副作用。
 * 暴露 API：
 * - user, loading
 * - signInWithPassword / signInWithOtp / signInWithOAuth / signOut
 */
import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { getSupabaseClient } from '../services/SupabaseClient'

export interface AuthUser {
  id: string
  email?: string
}

interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  signInWithPassword: (email: string, password: string) => Promise<void>
  signInWithOtp: (email: string) => Promise<void>
  signInWithOAuth: (provider: 'github' | 'google' | 'gitlab' | 'bitbucket') => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const client = await getSupabaseClient()
      if (!client) { setLoading(false); return }
      const { data } = await client.auth.getSession()
      const sessUser = data?.session?.user
      setUser(sessUser ? { id: sessUser.id, email: sessUser.email ?? undefined } : null)
      const { data: sub } = client.auth.onAuthStateChange((_event: any, session: any) => {
        const u = session?.user
        setUser(u ? { id: u.id, email: u.email ?? undefined } : null)
      })
      setLoading(false)
      return () => { sub?.subscription?.unsubscribe?.() }
    })()
  }, [])

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const client = await getSupabaseClient()
    if (!client) throw new Error('Supabase 未配置')
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signInWithOtp = useCallback(async (email: string) => {
    const client = await getSupabaseClient()
    if (!client) throw new Error('Supabase 未配置')
    const options: any = { email }
    if (typeof window !== 'undefined') {
      options.options = { emailRedirectTo: window.location.origin }
    }
    const { error } = await client.auth.signInWithOtp(options)
    if (error) throw error
  }, [])

  const signInWithOAuth = useCallback(async (provider: 'github' | 'google' | 'gitlab' | 'bitbucket') => {
    const client = await getSupabaseClient()
    if (!client) throw new Error('Supabase 未配置')
    const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined } })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const client = await getSupabaseClient()
    if (!client) return
    await client.auth.signOut()
  }, [])

  const value = useMemo<AuthContextType>(() => ({ user, loading, signInWithPassword, signInWithOtp, signInWithOAuth, signOut }), [user, loading, signInWithPassword, signInWithOtp, signInWithOAuth, signOut])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
