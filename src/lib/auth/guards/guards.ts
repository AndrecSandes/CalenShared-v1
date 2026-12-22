import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getSessionCookie } from '../cookies';
import { getSession, type SessionUser } from '../session';

export async function getCurrentUser(): Promise<SessionUser | null> {
  const sessionId = await getSessionCookie();
  if (!sessionId) {
    return null;
  }

  const session = await getSession(prisma, sessionId);
  if (!session) {
    return null;
  }

  return session.user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  return user;
}