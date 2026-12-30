import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/route";
import { syncPlan } from "@/lib/bracket";
import { applyPlan } from "@/lib/knockout";

// Vervangt de uitslag van een wedstrijd en werkt de eindfase bij
export async function saveResult(matchId, sets, status) {
  const match = await prisma.match.findUnique({ where: { id: matchId }, include: { poule: true } });
  if (!match) fail("Wedstrijd niet gevonden.", 404);

  // In de eindfase bepaalt de uitslag wie doorgaat
  let plan = null;
  if (match.poule.bracket) {
    const matches = await prisma.match.findMany({
      where: { pouleId: match.pouleId },
      include: { setResults: true, teams: { orderBy: { id: "asc" } } },
    });
    plan = syncPlan(match.poule.bracket, matches.map((m) => (m.id === matchId ? { ...m, setResults: sets } : m)));
    if (plan.remove.some((m) => m.setResults.length)) {
      fail("De volgende ronde is al gespeeld. Wis eerst die score.", 409);
    }
  }

  await prisma.$transaction([
    prisma.setResult.deleteMany({ where: { matchId } }),
    ...sets.map(({ team1Score, team2Score }, i) =>
      prisma.setResult.create({ data: { matchId, setNumber: i + 1, team1Score, team2Score } })
    ),
    prisma.match.update({ where: { id: matchId }, data: { status } }),
  ]);
  if (plan) await applyPlan(match.poule, plan);
}
