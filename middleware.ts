// middleware.ts
// Protection des routes — à la racine du projet

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

// Routes publiques (pas besoin d'être connecté)
const PUBLIC_ROUTES = ['/login', '/register', '/']

// Routes réservées aux coiffeurs
const HAIRDRESSER_ROUTES = ['/dashboard']

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh de la session
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // Rediriger vers login si non connecté sur une route protégée
  if (!user && !PUBLIC_ROUTES.some((r) => pathname.startsWith(r))) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Déjà connecté → carte (sauf reconnexion explicite avec un autre compte)
  const reconnect = request.nextUrl.searchParams.get('reconnect') === '1'
  if (user && (pathname === '/login' || pathname === '/register') && !reconnect) {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  // Accueil public : les connectés vont vers /home
  if (user && pathname === '/') {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  // Vérifier le rôle pour les routes coiffeur
  if (user && HAIRDRESSER_ROUTES.some((r) => pathname.startsWith(r))) {
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'hairdresser') {
      return NextResponse.redirect(new URL('/map', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
