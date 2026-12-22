import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { prismaTest } from '@/lib/db/prisma-test';
import { register, login, logout } from './auth.service';
import { EmailTakenError, InvalidCredentialsError, ValidationError } from '@/lib/errors';

describe('auth.service (integration)', () => {
  beforeEach(async () => {
    await prismaTest.session.deleteMany();
    await prismaTest.user.deleteMany();
  });

  afterAll(async () => {
    await prismaTest.$disconnect();
  });

  describe('register', () => {
    const validInput = {
      name: 'André',
      email: 'andre@example.com',
      password: 'senha12345',
    };

    it('cria usuário e sessão, e não retorna passwordHash', async () => {
      const result = await register(prismaTest, validInput);

      expect(result.user.email).toBe('andre@example.com');
      expect(result.user.name).toBe('André');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.session.sessionId).toHaveLength(64);
      expect(result.session.user.id).toBe(result.user.id);

      const inDb = await prismaTest.user.findUnique({ where: { email: 'andre@example.com' } });
      expect(inDb).not.toBeNull();
      expect(inDb?.passwordHash).not.toBe('senha12345');
      expect(inDb?.passwordHash.startsWith('$argon2id$')).toBe(true);
    });

    it('lança EmailTakenError para email duplicado', async () => {
      await register(prismaTest, validInput);
      await expect(register(prismaTest, validInput)).rejects.toThrow(EmailTakenError);
    });

    it('lança ValidationError para input inválido', async () => {
      await expect(
        register(prismaTest, { name: 'A', email: 'invalido', password: '123' }),
      ).rejects.toThrow(ValidationError);
    });

    it('normaliza email (lowercase + trim) antes de salvar', async () => {
      const result = await register(prismaTest, {
        ...validInput,
        email: '  Andre@Example.COM  ',
      });
      expect(result.user.email).toBe('andre@example.com');
    });
  });

  describe('login', () => {
    const validInput = {
      name: 'André',
      email: 'andre@example.com',
      password: 'senha12345',
    };

    beforeEach(async () => {
      await register(prismaTest, validInput);
    });

    it('faz login com credenciais corretas e cria nova sessão', async () => {
      const result = await login(prismaTest, {
        email: 'andre@example.com',
        password: 'senha12345',
      });

      expect(result.user.email).toBe('andre@example.com');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.session.sessionId).toHaveLength(64);
    });

    it('lança InvalidCredentialsError para senha errada', async () => {
      await expect(
        login(prismaTest, { email: 'andre@example.com', password: 'senhaerrada' }),
      ).rejects.toThrow(InvalidCredentialsError);
    });

    it('lança InvalidCredentialsError para email inexistente', async () => {
      await expect(
        login(prismaTest, { email: 'naoexiste@example.com', password: 'senha12345' }),
      ).rejects.toThrow(InvalidCredentialsError);
    });

    it('lança ValidationError para input inválido', async () => {
      await expect(login(prismaTest, { email: 'invalido', password: '' })).rejects.toThrow(
        ValidationError,
      );
    });
  });

  describe('logout', () => {
    it('deleta a sessão', async () => {
      const { session } = await register(prismaTest, {
        name: 'André',
        email: 'andre@example.com',
        password: 'senha12345',
      });

      await logout(prismaTest, session.sessionId);

      const inDb = await prismaTest.session.findUnique({ where: { id: session.sessionId } });
      expect(inDb).toBeNull();
    });

    it('é idempotente para sessão inexistente', async () => {
      await expect(logout(prismaTest, 'nao-existe')).resolves.toBeUndefined();
    });
  });
});