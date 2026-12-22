import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { prismaTest } from '@/lib/db/prisma-test';
import { createSession, getSession, deleteSession, deleteExpiredSessions } from './session';

describe('session (integration)', () => {
  let userId: string;

  beforeEach(async () => {
    await prismaTest.session.deleteMany();
    await prismaTest.user.deleteMany();
    const user = await prismaTest.user.create({
      data: {
        email: `test-${Date.now()}-${Math.random()}@example.com`,
        name: 'Test User',
        passwordHash: 'hash-de-teste',
      },
    });
    userId = user.id;
  });

  afterAll(async () => {
    await prismaTest.$disconnect();
  });

  it('createSession cria sessão no banco e retorna dados do usuário', async () => {
    const session = await createSession(prismaTest, userId);
    expect(session.sessionId).toHaveLength(64);
    expect(session.user.id).toBe(userId);
    expect(session.user.email).toContain('test-');
    expect(session.expiresAt).toBeInstanceOf(Date);

    const inDb = await prismaTest.session.findUnique({ where: { id: session.sessionId } });
    expect(inDb).not.toBeNull();
  });

  it('getSession retorna a sessão existente', async () => {
    const created = await createSession(prismaTest, userId);
    const found = await getSession(prismaTest, created.sessionId);
    expect(found).not.toBeNull();
    expect(found?.user.id).toBe(userId);
  });

  it('getSession retorna null para sessão inexistente', async () => {
    const found = await getSession(prismaTest, 'nao-existe');
    expect(found).toBeNull();
  });

  it('getSession retorna null e deleta sessão expirada', async () => {
    const created = await createSession(prismaTest, userId);
    await prismaTest.session.update({
      where: { id: created.sessionId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const found = await getSession(prismaTest, created.sessionId);
    expect(found).toBeNull();

    const inDb = await prismaTest.session.findUnique({ where: { id: created.sessionId } });
    expect(inDb).toBeNull();
  });

  it('deleteSession remove a sessão', async () => {
    const created = await createSession(prismaTest, userId);
    await deleteSession(prismaTest, created.sessionId);
    const inDb = await prismaTest.session.findUnique({ where: { id: created.sessionId } });
    expect(inDb).toBeNull();
  });

  it('deleteSession é idempotente para sessão inexistente', async () => {
    await expect(deleteSession(prismaTest, 'nao-existe')).resolves.toBeUndefined();
  });

  it('deleteExpiredSessions remove apenas sessões expiradas', async () => {
    const expired = await createSession(prismaTest, userId);
    const valid = await createSession(prismaTest, userId);
    await prismaTest.session.update({
      where: { id: expired.sessionId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const count = await deleteExpiredSessions(prismaTest);
    expect(count).toBe(1);

    const expiredInDb = await prismaTest.session.findUnique({ where: { id: expired.sessionId } });
    const validInDb = await prismaTest.session.findUnique({ where: { id: valid.sessionId } });
    expect(expiredInDb).toBeNull();
    expect(validInDb).not.toBeNull();
  });
});