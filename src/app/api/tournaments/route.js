import { prisma } from "@/lib/prisma";
import { route, body, query, id, text, fail } from "@/lib/route";

const data = ({ name, date, session }) => ({
  name: text(name, "Naam"),
  date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : fail("Kies een geldige datum."),
  session: ["VM", "NM"].includes(session) ? session : fail("Kies voor- of namiddag."),
});

export const GET = route(
  () => prisma.tournament.findMany({ orderBy: [{ date: "asc" }, { session: "desc" }] }),
  { isPublic: true }
);

export const POST = route(async (req) => prisma.tournament.create({ data: data(await body(req)) }));

export const PUT = route(async (req) => {
  const input = await body(req);
  return prisma.tournament.update({ where: { id: id(input.id) }, data: data(input) });
});

export const DELETE = route(async (req) => {
  const tournamentId = id(query(req, "id"));
  const where = { tournamentId };
  await prisma.$transaction([
    prisma.match.deleteMany({ where }),
    prisma.standing.deleteMany({ where }),
    prisma.team.deleteMany({ where }),
    prisma.poule.deleteMany({ where }),
    prisma.playerTournament.deleteMany({ where }),
    prisma.tournament.delete({ where: { id: tournamentId } }),
  ]);
});
