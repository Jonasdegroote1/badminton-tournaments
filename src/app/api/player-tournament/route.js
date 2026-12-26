import { prisma } from "@/lib/prisma";
import { route, body, query, id, fail } from "@/lib/route";

export const POST = route(async (req) => {
  const input = await body(req);
  const data = { playerId: id(input.playerId, "speler"), tournamentId: id(input.tournamentId, "toernooi") };
  if (await prisma.playerTournament.findFirst({ where: data })) fail("Speler zit al in dit toernooi.", 409);
  return prisma.playerTournament.create({ data });
});

export const DELETE = route(async (req) => {
  const playerId = id(query(req, "playerId"), "speler");
  const tournamentId = id(query(req, "tournamentId"), "toernooi");
  const inTeam = await prisma.team.count({
    where: { tournamentId, OR: [{ player1Id: playerId }, { player2Id: playerId }] },
  });
  if (inTeam) fail("Deze speler zit nog in een team. Verwijder eerst het team.", 409);
  await prisma.playerTournament.deleteMany({ where: { playerId, tournamentId } });
});
