// Basisgegevens die de app nodig heeft. Mag meerdere keren draaien.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  await prisma.role.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: "admin" } });

  for (const name of ["zeer sterk", "sterk", "gemiddeld", "zwak"]) {
    await prisma.strength.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (let i = 1; i <= 10; i++) {
    const name = `Terrein ${i}`;
    await prisma.court.upsert({ where: { name }, update: {}, create: { name } });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
