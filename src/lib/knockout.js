import { prisma } from "@/lib/prisma";

// Voert een syncPlan uit: volgende rondes aanmaken, achterhaalde (ongespeelde) wedstrijden weghalen
export function applyPlan(poule, plan) {
  return prisma.$transaction([
    prisma.match.deleteMany({ where: { id: { in: plan.remove.map((m) => m.id) } } }),
    ...plan.create.map(({ a, b, round }) =>
      prisma.match.create({
        data: {
          pouleId: poule.id,
          tournamentId: poule.tournamentId,
          status: "Scheduled",
          round,
          teams: { create: [{ teamId: a }, { teamId: b }] },
        },
      })
    ),
  ]);
}
