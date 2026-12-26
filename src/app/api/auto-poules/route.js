import { prisma } from "@/lib/prisma";
import { route, body, id, fail } from "@/lib/route";
import { distribute } from "@/lib/distribute";
import { roundRobin } from "@/lib/roundRobin";

// Alleen teams zonder poule; bestaande poules blijven zoals ze zijn
export const POST = route(async (req) => {
  const input = await body(req);
  const tournamentId = id(input.tournamentId, "toernooi");
  const size = id(input.size, "poulegrootte");
  if (size < 3 || size > 8) fail("Kies 3 tot 8 teams per poule.");
  const teams = await prisma.team.findMany({ where: { tournamentId, pouleId: null }, include: { strength: true }, orderBy: { id: "asc" } });
  const plan = distribute(teams, size);
  if (!plan.length) fail("Er zijn niet genoeg vrije teams om poules te maken.");

  await prisma.$transaction(
    async (tx) => {
      for (const { name, strengthId, teamIds } of plan) {
        const poule = await tx.poule.create({ data: { name, strengthId, tournamentId } });
        await tx.team.updateMany({ where: { id: { in: teamIds } }, data: { pouleId: poule.id } });
        for (const [a, b] of roundRobin(teamIds)) {
          await tx.match.create({
            data: { pouleId: poule.id, tournamentId, status: "Scheduled", teams: { create: [{ teamId: a }, { teamId: b }] } },
          });
        }
      }
    },
    { timeout: 30000 }
  );
  return { poules: plan.length };
});
