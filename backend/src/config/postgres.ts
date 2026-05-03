import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

export const connectPostgres = async (): Promise<void> => {
  await prisma.$connect();
};

export const closePostgres = async (): Promise<void> => {
  await prisma.$disconnect();
};
