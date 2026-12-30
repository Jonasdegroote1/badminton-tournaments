import { prisma } from "@/lib/prisma";
import { route, body, id, text, fail, matchInclude, playerName } from "@/lib/route";
import { calculateStandings } from "@/lib/calculateStandings";
import { buildBracket, syncPlan } from "@/lib/bracket";
import { applyPlan } from "@/lib/knockout";
import { withdrawnTeams } from "@/lib/walkover";

export const POST = route(async (req) => {
  const input = await body(req);
  const tournamentId = id(input.tournamentId, "toernooi");
  const perPoule = id(input.perPoule, "aantal");
  const ids = Array.isArray(input.pouleIds) ? [...new Set(input.pouleIds)].map((x) => id(x, "poule")) : [];

  // teams die wel de poule speelden maar niet meedoen met de eindfase
  const excluded = new Set(Array.isArray(input.excludeIds) ? input.excludeIds.map((x) => id(x, "team")) : []);
  const poules = await prisma.poule.findMany({
    where: { id: { in: ids }, tournamentId },
    include: {
      teams: { include: { player1: playerName, player2: playerName } },
      matches: { include: matchInclude },
    },
    orderBy: { name: "asc" },
  });
  if (!ids.length || poules.length !== ids.length || poules.some((p) => p.bracket)) fail("Kies een of meer gewone poules.");
  for (const poule of poules) {
    const out = withdrawnTeams(poule.matches);
    if (poule.teams.filter((t) => !out.has(t.id) && !excluded.has(t.id)).length < perPoule) fail(`${poule.name} heeft minder dan ${perPoule} teams die kunnen doorgaan.`);
    if (!poule.matches.length || poule.matches.some((m) => !m.setResults.length)) {
      fail(`${poule.name} is nog niet volledig gespeeld.`, 409);
    }
  }
  if (poules.length * perPoule < 2) fail("Er moeten minstens 2 teams doorgaan.");

  // wie afgemeld of uitgevinkt is, gaat niet door
  const standings = poules.map((poule) => {
    const out = withdrawnTeams(poule.matches);
    return calculateStandings(poule).filter((row) => !out.has(row.teamId) && !excluded.has(row.teamId));
  });
  const bracket = buildBracket(standings, perPoule);
  const knockout = await prisma.poule.create({
    data: { name: text(input.name, "Naam"), tournamentId, strengthId: poules[0].strengthId, bracket },
  });
  await applyPlan(knockout, syncPlan(bracket, []));
  return knockout;
});
