import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@/generated/prisma/client';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export interface SessionData {
  sessionId: string;
  user: SessionUser;
  expiresAt: Date;
}

export async function createSession(
  prisma: PrismaClient,
  userId: string,
): Promise<SessionData> {
  const sessionId = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const session = await prisma.session.create({
    data: { id: sessionId, userId, expiresAt },
    include: {
      user: { select: { id: true, email: true, name: true } },
    },
  });

  return {
    sessionId: session.id,
    user: session.user,
    expiresAt: session.expiresAt,
  };
}

export async function getSession(
  prisma: PrismaClient,
  sessionId: string,
): Promise<SessionData | null> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      user: { select: { id: true, email: true, name: true } },
    },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: sessionId } });
    return null;
  }

  return {
    sessionId: session.id,
    user: session.user,
    expiresAt: session.expiresAt,
  };
}

export async function deleteSession(prisma: PrismaClient, sessionId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { id: sessionId } });
}

export async function deleteExpiredSessions(prisma: PrismaClient): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return result.count;
}