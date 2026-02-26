/**
 * POST /api/auth/login
 * Authenticates a user and issues a JWT cookie
 */
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyPassword, generateToken, setAuthCookie } from '@/lib/auth'
import { LoginSchema } from '@/lib/validation'
import { logger } from '@/lib/logger'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate input
    const result = LoginSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error.errors[0].message },
        { status: 400 }
      )
    }

    const { email, password } = result.data

    // Fetch user — use consistent timing to prevent enumeration
    const user = await prisma.user.findUnique({ where: { email } })

    // Always run bcrypt to prevent timing attacks even if user not found
    const validPassword = user
      ? await verifyPassword(password, user.passwordHash)
      : await verifyPassword(password, '$2a$12$invalidhashfortimingprotection12')

    if (!user || !validPassword) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Issue JWT cookie
    const token = generateToken({ userId: user.id, email: user.email })
    setAuthCookie(token)

    logger.info('User logged in', { userId: user.id })

    return NextResponse.json({
      success: true,
      data: { id: user.id, email: user.email, createdAt: user.createdAt },
      message: 'Login successful',
    })
  } catch (err) {
    logger.error('Login error', { error: String(err) })
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
