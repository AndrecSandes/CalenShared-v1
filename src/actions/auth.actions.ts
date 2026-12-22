'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/prisma';
import { register, login, logout } from '@/services/auth.service';
import { setSessionCookie, clearSessionCookie, getSessionCookie } from '@/lib/auth/cookies';
import { AppError, ValidationError } from '@/lib/errors';

export interface AuthActionState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  try {
    const result = await register(prisma, {
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
    });

    await setSessionCookie(result.session.sessionId);
  } catch (error) {
    if (error instanceof ValidationError) {
      return { error: 'Dados inválidos', fieldErrors: error.fieldErrors };
    }
    if (error instanceof AppError) {
      return { error: error.message };
    }
    return { error: 'Erro inesperado. Tente novamente.' };
  }

  revalidatePath('/dashboard');
  redirect('/dashboard');
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  try {
    const result = await login(prisma, {
      email: formData.get('email'),
      password: formData.get('password'),
    });

    await setSessionCookie(result.session.sessionId);
  } catch (error) {
    if (error instanceof ValidationError) {
      return { error: 'Dados inválidos', fieldErrors: error.fieldErrors };
    }
    if (error instanceof AppError) {
      return { error: error.message };
    }
    return { error: 'Erro inesperado. Tente novamente.' };
  }

  revalidatePath('/dashboard');
  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  try {
    const sessionId = await getSessionCookie();
    if (sessionId) {
      await logout(prisma, sessionId);
    }
  } catch {
    // logout é idempotente
  }

  await clearSessionCookie();
  revalidatePath('/');
  redirect('/login');
}