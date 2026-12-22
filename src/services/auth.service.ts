import type { PrismaClient } from '@/generated/prisma/client';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { createSession, deleteSession, type SessionData } from '@/lib/auth/session';
import { registerSchema, loginSchema } from '@/lib/validations/auth.schema';
import { EmailTakenError, InvalidCredentialsError, ValidationError } from '@/lib/errors';

export interface AuthResult {
  user: { id: string; email: string; name: string };
  session: SessionData;
}

export async function register(prisma: PrismaClient, input: unknown): Promise<AuthResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.flatten().fieldErrors);
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new EmailTakenError();
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, email: true, name: true },
  });

  const session = await createSession(prisma, user.id);

  return { user, session };
}

export async function login(prisma: PrismaClient, input: unknown): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.flatten().fieldErrors);
  }

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new InvalidCredentialsError();
  }

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    throw new InvalidCredentialsError();
  }

  const session = await createSession(prisma, user.id);

  return {
    user: { id: user.id, email: user.email, name: user.name },
    session,
  };
}

export async function logout(prisma: PrismaClient, sessionId: string): Promise<void> {
  await deleteSession(prisma, sessionId);
}