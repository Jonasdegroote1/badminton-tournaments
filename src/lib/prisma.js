import { PrismaClient } from '@prisma/client'

// Voorkom meerdere Prisma instanties tijdens development (door hot reloads)
const globalForPrisma = globalThis

const prisma = globalForPrisma.prisma ??
  new PrismaClient({
    log: [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export { prisma }
