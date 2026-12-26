import { prisma } from "@/lib/prisma";
import { route, body, query, id, matchInclude, fail } from "@/lib/route";

export const GET = route((req) =>
  prisma.match.findMany({
    where: { tournamentId: id(query(req, "tournamentId"), "toernooi") },
    include: { ...matchInclude, poule: true, court: true },
    orderBy: { id: "asc" },
  })
);

// Terrein toewijzen of weghalen
export const PUT = route(async (req) => {
  const input = await body(req);
  const courtId = input.courtId ? id(input.courtId, "terrein") : null;
  if (courtId && !(await prisma.court.findUnique({ where: { id: courtId } }))) fail("Terrein niet gevonden.", 404);
  return prisma.match.update({ where: { id: id(input.id) }, data: { courtId } });
});
