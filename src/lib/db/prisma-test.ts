import 'dotenv/config';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

function createTestPrismaClient() {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('TEST_DATABASE_URL environment variable is not set');
  }

  const adapter = new PrismaMariaDb(databaseUrl);

  return new PrismaClient({ adapter });
}

export const prismaTest = createTestPrismaClient();