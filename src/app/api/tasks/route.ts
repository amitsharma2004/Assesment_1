/**
 * Task Collection Routes
 * GET  /api/tasks  — paginated list with filter + search
 * POST /api/tasks  — create new task
 */
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { encrypt, decrypt } from '@/lib/encryption'
import { CreateTaskSchema, TaskQuerySchema } from '@/lib/validation'
import { logger } from '@/lib/logger'

/** Formats a raw task row, decrypting the payload if present */
function formatTask(task: {
  id: string
  title: string
  description: string
  encryptedPayload: string | null
  status: string
  userId: string
  createdAt: Date
  updatedAt: Date
}) {
  // Decrypt stored payload to get the original description
  let decryptedDescription = task.description
  if (task.encryptedPayload) {
    try {
      decryptedDescription = decrypt(task.encryptedPayload)
    } catch {
      decryptedDescription = task.description
    }
  }
  return {
    id: task.id,
    title: task.title,
    description: decryptedDescription,
    status: task.status,
    userId: task.userId,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }
}

/** GET /api/tasks — list with pagination, filtering, and search */
export async function GET(req: NextRequest) {
  const authUser = getAuthUser()
  if (!authUser) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const query = TaskQuerySchema.safeParse(Object.fromEntries(searchParams))

    if (!query.success) {
      return NextResponse.json(
        { success: false, error: query.error.errors[0].message },
        { status: 400 }
      )
    }

    const { page, limit, status, search } = query.data
    const skip = (page - 1) * limit

    // Build where clause — always scope to authenticated user
    const where: Record<string, unknown> = { userId: authUser.userId }
    if (status) where.status = status
    if (search) {
      // Case-insensitive title search
      where.title = { contains: search, mode: 'insensitive' }
    }

    // Run count and data queries in parallel for efficiency
    const [total, tasks] = await Promise.all([
      prisma.task.count({ where }),
      prisma.task.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ])

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      success: true,
      data: tasks.map(formatTask),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (err) {
    logger.error('Get tasks error', { error: String(err), userId: authUser.userId })
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

/** POST /api/tasks — create a new task */
export async function POST(req: NextRequest) {
  const authUser = getAuthUser()
  if (!authUser) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const result = CreateTaskSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error.errors[0].message },
        { status: 400 }
      )
    }

    const { title, description, status } = result.data
    const descriptionStr: string = description as string

    // Encrypt the description for secure storage
    const encryptedPayload = descriptionStr ? encrypt(descriptionStr) : null

    const task = await prisma.task.create({
      data: {
        title,
        description: '', // Store plaintext as empty; encrypted version in encryptedPayload
        encryptedPayload,
        status,
        userId: authUser.userId,
      },
    })

    logger.info('Task created', { taskId: task.id, userId: authUser.userId })

    return NextResponse.json(
      {
        success: true,
        data: formatTask({ ...task, description: descriptionStr }),
        message: 'Task created successfully',
      },
      { status: 201 }
    )
  } catch (err) {
    logger.error('Create task error', { error: String(err), userId: authUser.userId })
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
