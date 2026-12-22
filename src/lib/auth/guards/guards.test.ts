import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => mockCookieStore),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock('@/lib/db/prisma', () => ({
  prisma: {
    session: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

import { getCurrentUser, requireUser } from './guards';
import { prisma } from '@/lib/db/prisma';

describe('guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCurrentUser', () => {
    it('retorna null se não há cookie de sessão', async () => {
      mockCookieStore.get.mockReturnValue(undefined);
      const user = await getCurrentUser();
      expect(user).toBeNull();
    });

    it('retorna null se a sessão não existe no banco', async () => {
      mockCookieStore.get.mockReturnValue({ value: 'session-id' });
      vi.mocked(prisma.session.findUnique).mockResolvedValue(null);
      const user = await getCurrentUser();
      expect(user).toBeNull();
    });

    it('retorna o usuário se a sessão é válida', async () => {
      mockCookieStore.get.mockReturnValue({ value: 'session-id' });
      vi.mocked(prisma.session.findUnique).mockResolvedValue({
        id: 'session-id',
        userId: 'user-id',
        expiresAt: new Date(Date.now() + 100000),
        createdAt: new Date(),
        user: { id: 'user-id', email: 'a@b.com', name: 'André' },
      } as never);
      const user = await getCurrentUser();
      expect(user).toEqual({ id: 'user-id', email: 'a@b.com', name: 'André' });
    });

    it('retorna null e deleta sessão expirada', async () => {
      mockCookieStore.get.mockReturnValue({ value: 'session-id' });
      vi.mocked(prisma.session.findUnique).mockResolvedValue({
        id: 'session-id',
        userId: 'user-id',
        expiresAt: new Date(Date.now() - 1000),
        createdAt: new Date(),
        user: { id: 'user-id', email: 'a@b.com', name: 'André' },
      } as never);
      vi.mocked(prisma.session.delete).mockResolvedValue({} as never);
      const user = await getCurrentUser();
      expect(user).toBeNull();
      expect(prisma.session.delete).toHaveBeenCalledWith({ where: { id: 'session-id' } });
    });
  });

  describe('requireUser', () => {
    it('retorna o usuário se autenticado', async () => {
      mockCookieStore.get.mockReturnValue({ value: 'session-id' });
      vi.mocked(prisma.session.findUnique).mockResolvedValue({
        id: 'session-id',
        userId: 'user-id',
        expiresAt: new Date(Date.now() + 100000),
        createdAt: new Date(),
        user: { id: 'user-id', email: 'a@b.com', name: 'André' },
      } as never);
      const user = await requireUser();
      expect(user.id).toBe('user-id');
    });

    it('redireciona para /login se não autenticado', async () => {
      mockCookieStore.get.mockReturnValue(undefined);
      await expect(requireUser()).rejects.toThrow('REDIRECT:/login');
    });
  });
});