import { prisma } from "@/lib/prisma";
import { route, body, query, id, fail } from "@/lib/route";
import { roundRobin } from "@/lib/roundRobin";

// (Her)genereren vervangt alle wedstrijden en scores van de poule, in één transactie
export const POST = route(async (req) => {
  const pouleId = id((await body(req)).pouleId, "poule");
  const teams = await prisma.team.findMany({ where: { pouleId }, orderBy: { id: "asc" } });
  if (teams.length < 2) fail("Een poule heeft minstens 2 teams nodig.");

  await prisma.$transaction([
    prisma.match.deleteMany({ where: { pouleId } }),
    ...roundRobin(teams).map(([a, b]) =>
      prisma.match.create({
        data: {
          pouleId,
          tournamentId: a.tournamentId,
          status: "Scheduled",
          teams: { create: [{ teamId: a.id }, { teamId: b.id }] },
        },
      })
    ),
  ]);
});

export const DELETE = route(async (req) => {
  await prisma.match.deleteMany({ where: { pouleId: id(query(req, "pouleId"), "poule") } });
});
