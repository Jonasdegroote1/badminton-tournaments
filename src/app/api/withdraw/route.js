import { prisma } from "@/lib/prisma";
import { route, body, query, id, fail } from "@/lib/route";
import { saveResult } from "@/lib/saveResult";
import { walkoverSets, forfeitedBy } from "@/lib/walkover";

const matchesOf = (teamId) =>
  prisma.match.findMany({
    where: { teams: { some: { teamId } } },
    include: { setResults: true, teams: { orderBy: { id: "asc" } } },
    orderBy: { id: "asc" },
  });

// Team meldt zich af: alles wat nog niet gespeeld is, telt als verloren
export const POST = route(async (req) => {
  const teamId = id((await body(req)).teamId, "team");
  const open = (await matchesOf(teamId)).filter((m) => !m.setResults.length);
  if (!open.length) fail("Dit team heeft geen wedstrijden meer te spelen.");
  for (const match of open) {
    await saveResult(match.id, walkoverSets(match.teams[0].teamId === teamId ? 0 : 1), "Played");
  }
  return { count: open.length, freedCourt: open.some((m) => m.courtId) };
});

// Vergissing: de wedstrijden die het team zo verloor, moeten weer gespeeld worden
export const DELETE = route(async (req) => {
  const teamId = id(query(req, "teamId"), "team");
  const lost = (await matchesOf(teamId)).filter((m) => forfeitedBy(m, teamId));
  for (const match of lost.reverse()) {
    await saveResult(match.id, [], "Scheduled");
    await prisma.match.updateMany({ where: { id: match.id }, data: { courtId: null } });
  }
  return { count: lost.length };
});
