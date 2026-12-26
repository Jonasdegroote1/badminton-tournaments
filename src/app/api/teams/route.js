import { prisma } from "@/lib/prisma";
import { route, body, query, id, fail } from "@/lib/route";
import { CATEGORIES } from "@/lib/categories";

const category = (value) => (!value ? null : CATEGORIES.includes(value) ? value : fail("Onbekende categorie."));

export const GET = route((req) =>
  prisma.team.findMany({
    where: { tournamentId: id(query(req, "tournamentId"), "toernooi") },
    include: { player1: true, player2: true, strength: true, poule: true },
    orderBy: { id: "asc" },
  })
);

// Twee verschillende spelers, allebei ingeschreven, en dit duo bestaat nog niet
async function checkPlayers(tournamentId, player1Id, player2Id, teamId) {
  if (player1Id === player2Id) fail("Kies twee verschillende spelers.");
  const ids = [player1Id, player2Id].filter(Boolean);
  const linked = await prisma.playerTournament.count({ where: { tournamentId, playerId: { in: ids } } });
  if (linked < ids.length) fail("Beide spelers moeten in dit toernooi zitten.");
  const duplicate = await prisma.team.findFirst({
    where: {
      tournamentId,
      NOT: teamId ? { id: teamId } : undefined,
      OR: [{ player1Id, player2Id }, ...(player2Id ? [{ player1Id: player2Id, player2Id: player1Id }] : [])],
    },
  });
  if (duplicate) fail("Dit team bestaat al.", 409);
}

export const POST = route(async (req) => {
  const input = await body(req);
  const data = {
    tournamentId: id(input.tournamentId, "toernooi"),
    player1Id: id(input.player1Id, "speler 1"),
    player2Id: input.player2Id ? id(input.player2Id, "speler 2") : null,
    strengthId: id(input.strengthId, "sterkte"),
    category: category(input.category),
  };
  await checkPlayers(data.tournamentId, data.player1Id, data.player2Id);
  return prisma.team.create({ data });
});

// Alleen de meegegeven velden worden aangepast (ook gebruikt om in/uit een poule te zetten)
export const PUT = route(async (req) => {
  const input = await body(req);
  const team = await prisma.team.findUnique({ where: { id: id(input.id) }, include: { _count: { select: { matches: true } } } });
  if (!team) fail("Team niet gevonden.", 404);

  const data = {};
  if (input.player1Id !== undefined) data.player1Id = id(input.player1Id, "speler 1");
  if (input.player2Id !== undefined) data.player2Id = input.player2Id ? id(input.player2Id, "speler 2") : null;
  if (input.strengthId !== undefined) data.strengthId = id(input.strengthId, "sterkte");
  if (input.category !== undefined) data.category = category(input.category);
  if (input.pouleId !== undefined) data.pouleId = input.pouleId ? id(input.pouleId, "poule") : null;

  const next = { ...team, ...data };
  const playersChanged = next.player1Id !== team.player1Id || next.player2Id !== team.player2Id;
  const pouleChanged = next.pouleId !== team.pouleId;

  if (team._count.matches && playersChanged) {
    fail("Dit team heeft al wedstrijden. Wis eerst de wedstrijden van de poule.", 409);
  }
  // Verplaatsen met wedstrijden moet bewust bevestigd zijn: die wedstrijden en scores verdwijnen
  if (team._count.matches && pouleChanged && !input.dropMatches) {
    fail("Dit team heeft al wedstrijden. Bevestig dat die mogen verdwijnen.", 409);
  }
  if (playersChanged) await checkPlayers(team.tournamentId, next.player1Id, next.player2Id, team.id);
  if (!pouleChanged) return prisma.team.update({ where: { id: team.id }, data });

  let target = null;
  if (next.pouleId) {
    target = await prisma.poule.findUnique({
      where: { id: next.pouleId },
      include: { teams: true, _count: { select: { matches: true } } },
    });
    if (target?.tournamentId !== team.tournamentId) fail("Deze poule hoort bij een ander toernooi.");
    if (target.bracket) fail("Teams komen in de eindfase via de poulestanden.");
  }
  // Heeft de nieuwe poule al een schema, dan speelt het team daar tegen iedereen.
  // Een poule met maar 1 team kon nog geen schema hebben: dat ene duel komt er dan bij.
  const opponents =
    target && (target._count.matches || (team._count.matches && target.teams.length === 1)) ? target.teams : [];

  // Alleen de wedstrijden van dit team verdwijnen (sets gaan mee); de rest blijft staan
  const [, updated] = await prisma.$transaction([
    // eindfasewedstrijden blijven staan
    prisma.match.deleteMany({ where: { pouleId: team.pouleId ?? 0, teams: { some: { teamId: team.id } } } }),
    prisma.team.update({ where: { id: team.id }, data }),
    ...opponents.map((opponent) =>
      prisma.match.create({
        data: {
          pouleId: target.id,
          tournamentId: team.tournamentId,
          status: "Scheduled",
          teams: { create: [{ teamId: opponent.id }, { teamId: team.id }] },
        },
      })
    ),
  ]);
  return updated;
});

export const DELETE = route(async (req) => {
  const teamId = id(query(req, "id"));
  if (await prisma.teamsInMatch.count({ where: { teamId } })) {
    fail("Dit team heeft al wedstrijden. Wis eerst de wedstrijden van de poule.", 409);
  }
  const team = await prisma.team.findUnique({ where: { id: teamId }, include: { tournament: { include: { poules: true } } } });
  if (team?.tournament.poules.some((p) => p.bracket?.includes(teamId))) {
    fail("Dit team staat in de eindfase. Verwijder eerst die eindfase.", 409);
  }
  await prisma.team.delete({ where: { id: teamId } });
});
