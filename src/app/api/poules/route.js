import { prisma } from "@/lib/prisma";
import { route, body, query, id, text, playerName, matchInclude } from "@/lib/route";

// Publieke route (resultatenpagina): nooit mail of telefoon meesturen
export const GET = route(
  (req) =>
    prisma.poule.findMany({
      where: { tournamentId: id(query(req, "tournamentId"), "toernooi") },
      include: {
        strength: true,
        teams: { include: { player1: playerName, player2: playerName, strength: true }, orderBy: { id: "asc" } },
        matches: { include: matchInclude, orderBy: { id: "asc" } },
      },
      orderBy: { name: "asc" },
    }),
  { isPublic: true }
);

export const POST = route(async (req) => {
  const input = await body(req);
  return prisma.poule.create({
    data: {
      name: text(input.name, "Naam"),
      tournamentId: id(input.tournamentId, "toernooi"),
      strengthId: id(input.strengthId, "sterkte"),
    },
  });
});

export const PUT = route(async (req) => {
  const input = await body(req);
  return prisma.poule.update({
    where: { id: id(input.id) },
    data: { name: text(input.name, "Naam"), strengthId: id(input.strengthId, "sterkte") },
  });
});

// Wedstrijden verdwijnen mee, de teams blijven bestaan
export const DELETE = route(async (req) => {
  const pouleId = id(query(req, "id"));
  await prisma.$transaction([
    prisma.match.deleteMany({ where: { pouleId } }),
    prisma.standing.deleteMany({ where: { pouleId } }),
    prisma.team.updateMany({ where: { pouleId }, data: { pouleId: null } }),
    prisma.poule.delete({ where: { id: pouleId } }),
  ]);
});
