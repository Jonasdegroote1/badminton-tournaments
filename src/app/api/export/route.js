import { prisma } from "@/lib/prisma";
import { route, query, id, fail, matchInclude } from "@/lib/route";

// Back-up van één toernooi als JSON-bestand (bevat contactgegevens, dus alleen voor beheerders)
export const GET = route(async (req) => {
  const tournament = await prisma.tournament.findUnique({
    where: { id: id(query(req, "tournamentId"), "toernooi") },
    include: {
      playerTournaments: { include: { player: { include: { club: true } } } },
      teams: { include: { player1: true, player2: true, strength: true } },
      poules: { include: { matches: { include: matchInclude } } },
    },
  });
  if (!tournament) fail("Toernooi niet gevonden.", 404);
  const file = `backup-toernooi-${tournament.id}-${new Date().toISOString().slice(0, 10)}.json`;
  return new Response(JSON.stringify(tournament, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${file}"` },
  });
});
