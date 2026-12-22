export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class EmailTakenError extends AppError {
  constructor() {
    super('EMAIL_TAKEN', 'Este e-mail já está cadastrado');
    this.name = 'EmailTakenError';
  }
}

export class InvalidCredentialsError extends AppError {
  constructor() {
    super('INVALID_CREDENTIALS', 'E-mail ou senha inválidos');
    this.name = 'InvalidCredentialsError';
  }
}

export class ValidationError extends AppError {
  constructor(
    public readonly fieldErrors: Record<string, string[]>,
  ) {
    super('VALIDATION_ERROR', 'Dados inválidos');
    this.name = 'ValidationError';
  }
}