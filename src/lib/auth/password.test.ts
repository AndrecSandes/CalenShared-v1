import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password', () => {
  describe('hashPassword', () => {
    it('gera um hash diferente da senha original', async () => {
      const hash = await hashPassword('minhasenha123');
      expect(hash).not.toBe('minhasenha123');
      expect(hash.startsWith('$argon2id$')).toBe(true);
    });

    it('gera hashes diferentes para a mesma senha (salt aleatório)', async () => {
      const hash1 = await hashPassword('minhasenha123');
      const hash2 = await hashPassword('minhasenha123');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPassword', () => {
    it('retorna true para senha correta', async () => {
      const hash = await hashPassword('minhasenha123');
      const result = await verifyPassword(hash, 'minhasenha123');
      expect(result).toBe(true);
    });

    it('retorna false para senha incorreta', async () => {
      const hash = await hashPassword('minhasenha123');
      const result = await verifyPassword(hash, 'senhaerrada');
      expect(result).toBe(false);
    });

    it('retorna false para hash malformado em vez de lançar erro', async () => {
      const result = await verifyPassword('nao-e-um-hash-valido', 'qualquer');
      expect(result).toBe(false);
    });
  });
});