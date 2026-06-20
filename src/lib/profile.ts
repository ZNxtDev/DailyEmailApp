import 'server-only'
import { prisma } from '@/lib/prisma'

/** Ensure a profile row exists for the authenticated user (idempotent). */
export async function ensureProfile(userId: string, email?: string | null) {
  const displayName = email ? email.split('@')[0] : null
  return prisma.profile.upsert({
    where: { id: userId },
    update: {},
    create: { id: userId, displayName },
  })
}

/** Fetch a user's profile, or null if it does not exist yet. */
export async function getProfile(userId: string) {
  return prisma.profile.findUnique({ where: { id: userId } })
}
