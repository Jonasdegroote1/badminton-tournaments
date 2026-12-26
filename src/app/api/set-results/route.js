import { prisma } from "@/lib/prisma";
import { route, body, query, id, fail } from "@/lib/route";
import { checkSets } from "@/lib/scores";

const replace = (matchId, sets, status) =>
  prisma.$transaction([
    prisma.setResult.deleteMany({ where: { matchId } }),
    ...sets.map(({ team1Score, team2Score }, i) =>
      prisma.setResult.create({ data: { matchId, setNumber: i + 1, team1Score, team2Score } })
    ),
    prisma.match.update({ where: { id: matchId }, data: { status } }),
  ]);

// Scores opslaan of corrigeren
export const PUT = route(async (req) => {
  const input = await body(req);
  const matchId = id(input.matchId, "wedstrijd");
  const error = checkSets(input.sets);
  if (error) fail(error);
  await replace(matchId, input.sets, "Played");
});

export const DELETE = route(async (req) => {
  await replace(id(query(req, "matchId"), "wedstrijd"), [], "Scheduled");
});
