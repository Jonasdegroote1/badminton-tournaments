import { prisma } from "@/lib/prisma";
import { route, body, query, id, text, optional, fail } from "@/lib/route";

const data = ({ firstName, lastName, clubId, mail, phone }) => ({
  firstName: text(firstName, "Voornaam"),
  lastName: text(lastName, "Achternaam"),
  clubId: clubId ? id(clubId, "club") : null,
  mail: optional(mail),
  phone: optional(phone),
});

// Met ?tournamentId enkel de spelers van dat toernooi, anders iedereen
export const GET = route((req) => {
  const tournamentId = query(req, "tournamentId");
  return prisma.player.findMany({
    where: tournamentId ? { playerTournaments: { some: { tournamentId } } } : {},
    include: { club: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
});

export const POST = route(async (req) => {
  const input = await body(req);
  return prisma.player.create({
    data: {
      ...data(input),
      ...(input.tournamentId ? { playerTournaments: { create: { tournamentId: id(input.tournamentId) } } } : {}),
    },
  });
});

export const PUT = route(async (req) => {
  const input = await body(req);
  return prisma.player.update({ where: { id: id(input.id) }, data: data(input) });
});

export const DELETE = route(async (req) => {
  const playerId = id(query(req, "id"));
  if (await prisma.team.count({ where: { OR: [{ player1Id: playerId }, { player2Id: playerId }] } })) {
    fail("Deze speler zit nog in een team. Verwijder eerst het team.", 409);
  }
  await prisma.$transaction([
    prisma.playerTournament.deleteMany({ where: { playerId } }),
    prisma.player.delete({ where: { id: playerId } }),
  ]);
});
