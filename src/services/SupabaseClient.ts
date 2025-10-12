export type SupabaseLike = any

let clientPromise: Promise<SupabaseLike | null> | null = null

export const getSupabaseClient = async (): Promise<SupabaseLike | null> => {
  if (clientPromise) return clientPromise
  clientPromise = (async () => {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
    if (!url || !anonKey) return null
    try {
      const mod: any = await import('@supabase/supabase-js')
      if (!mod?.createClient) return null
      const client = mod.createClient(url, anonKey)
      return client
    } catch {
      return null
    }
  })()
  return clientPromise
}

