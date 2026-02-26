/**
 * Next.js Edge Middleware
 * Protects /dashboard/* routes — redirects unauthenticated users to /login
 * Redirects authenticated users away from /login and /register
 */
import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const PROTECTED_PATHS = ['/dashboard']
const AUTH_PATHS = ['/login', '/register']
const COOKIE_NAME = 'auth-token'

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = req.cookies.get(COOKIE_NAME)?.value

  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p))
  const isAuthPath = AUTH_PATHS.some((p) => pathname.startsWith(p))

  let isValidToken = false
  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET)
      await jwtVerify(token, secret)
      isValidToken = true
    } catch {
      isValidToken = false
    }
  }

  // Protect dashboard routes
  if (isProtected && !isValidToken) {
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('from', pathname)
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users away from login/register
  if (isAuthPath && isValidToken) {
    const url = req.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register'],
}
