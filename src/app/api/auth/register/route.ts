/**
 * POST /api/auth/register
 * Creates a new user account with hashed password
 */
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword, generateToken, setAuthCookie } from '@/lib/auth'
import { RegisterSchema } from '@/lib/validation'
import { logger } from '@/lib/logger'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate input with Zod
    const result = RegisterSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error.errors[0].message },
        { status: 400 }
      )
    }

    const { email, password } = result.data

    // Check for existing user
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Email already registered' },
        { status: 409 }
      )
    }

    // Hash password and create user
    const passwordHash = await hashPassword(password)
    const user = await prisma.user.create({
      data: { email, passwordHash },
      select: { id: true, email: true, createdAt: true },
    })

    // Issue JWT and set HTTP-only cookie
    const token = generateToken({ userId: user.id, email: user.email })
    setAuthCookie(token)

    logger.info('User registered', { userId: user.id, email: user.email })

    return NextResponse.json(
      {
        success: true,
        data: { id: user.id, email: user.email, createdAt: user.createdAt },
        message: 'Registration successful',
      },
      { status: 201 }
    )
  } catch (err) {
    logger.error('Register error', { error: String(err) })
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
