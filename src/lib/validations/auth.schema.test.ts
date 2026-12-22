import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema } from './auth.schema';

describe('registerSchema', () => {
  const validInput = {
    name: 'André',
    email: 'andre@example.com',
    password: 'senha12345',
  };

  it('aceita input válido', () => {
    const result = registerSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('rejeita nome com menos de 2 caracteres', () => {
    const result = registerSchema.safeParse({ ...validInput, name: 'A' });
    expect(result.success).toBe(false);
  });

  it('rejeita email inválido', () => {
    const result = registerSchema.safeParse({ ...validInput, email: 'nao-e-email' });
    expect(result.success).toBe(false);
  });

  it('rejeita senha com menos de 8 caracteres', () => {
    const result = registerSchema.safeParse({ ...validInput, password: '1234567' });
    expect(result.success).toBe(false);
  });

  it('normaliza email para lowercase e remove espaços', () => {
    const result = registerSchema.safeParse({
      ...validInput,
      email: '  Andre@Example.COM  ',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('andre@example.com');
    }
  });
});

describe('loginSchema', () => {
  const validInput = {
    email: 'andre@example.com',
    password: 'qualquer',
  };

  it('aceita input válido', () => {
    const result = loginSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('rejeita email inválido', () => {
    const result = loginSchema.safeParse({ ...validInput, email: 'invalido' });
    expect(result.success).toBe(false);
  });

  it('rejeita senha vazia', () => {
    const result = loginSchema.safeParse({ ...validInput, password: '' });
    expect(result.success).toBe(false);
  });
});