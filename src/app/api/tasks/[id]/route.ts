/**
 * Single Task Routes
 * GET    /api/tasks/:id  — retrieve one task
 * PUT    /api/tasks/:id  — update a task
 * DELETE /api/tasks/:id  — delete a task
 */
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { encrypt, decrypt } from '@/lib/encryption'
import { UpdateTaskSchema } from '@/lib/validation'
import { logger } from '@/lib/logger'

interface RouteParams {
  params: { id: string }
}

/** Resolves and authorises a task by id — returns null with response if not found/unauthorised */
async function resolveTask(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } })
  if (!task) return { task: null, error: NextResponse.json({ success: false, error: 'Task not found' }, { status: 404 }) }
  if (task.userId !== userId) return { task: null, error: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }) }
  return { task, error: null }
}

function decryptTask(task: {
  id: string; title: string; description: string; encryptedPayload: string | null;
  status: string; userId: string; createdAt: Date; updatedAt: Date
}) {
  let description = task.description
  if (task.encryptedPayload) {
    try { description = decrypt(task.encryptedPayload) } catch { /* keep original */ }
  }
  return { id: task.id, title: task.title, description, status: task.status, userId: task.userId, createdAt: task.createdAt, updatedAt: task.updatedAt }
}

/** GET /api/tasks/:id */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  const authUser = getAuthUser()
  if (!authUser) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { task, error } = await resolveTask(params.id, authUser.userId)
  if (error) return error

  return NextResponse.json({ success: true, data: decryptTask(task!) })
}

/** PUT /api/tasks/:id */
export async function PUT(req: NextRequest, { params }: RouteParams) {
  const authUser = getAuthUser()
  if (!authUser) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { task, error } = await resolveTask(params.id, authUser.userId)
  if (error) return error

  try {
    const body = await req.json()
    const result = UpdateTaskSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error.errors[0].message },
        { status: 400 }
      )
    }

    const { title, description, status } = result.data

    // Prepare update data
    const updateData: Record<string, unknown> = {}
    if (title !== undefined) updateData.title = title
    if (status !== undefined) updateData.status = status
    if (description !== undefined) {
      updateData.encryptedPayload = description ? encrypt(description) : null
      updateData.description = '' // keep plaintext field empty
    }

    const updated = await prisma.task.update({ where: { id: task!.id }, data: updateData })

    logger.info('Task updated', { taskId: updated.id, userId: authUser.userId })

    // For response, merge the plaintext description from request if provided
    const responseDesc = description !== undefined ? description : (
      updated.encryptedPayload ? (() => { try { return decrypt(updated.encryptedPayload!) } catch { return '' } })() : ''
    )

    return NextResponse.json({
      success: true,
      data: { ...decryptTask(updated), description: responseDesc },
      message: 'Task updated successfully',
    })
  } catch (err) {
    logger.error('Update task error', { error: String(err), taskId: params.id })
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

/** DELETE /api/tasks/:id */
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const authUser = getAuthUser()
  if (!authUser) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { task, error } = await resolveTask(params.id, authUser.userId)
  if (error) return error

  await prisma.task.delete({ where: { id: task!.id } })

  logger.info('Task deleted', { taskId: task!.id, userId: authUser.userId })

  return NextResponse.json({ success: true, message: 'Task deleted successfully' })
}
