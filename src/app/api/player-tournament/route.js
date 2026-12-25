import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function POST(request) {
  try {
  const denied = await requireAdmin();
  if (denied) return denied;

    const { playerId, tournamentId } = await request.json();

    if (await prisma.playerTournament.findFirst({ where: { playerId, tournamentId } })) {
      return new Response(JSON.stringify({ error: "Speler zit al in dit toernooi." }), { status: 409 });
    }

    const playerTournament = await prisma.playerTournament.create({
      data: {
        playerId,
        tournamentId,
      },
    });

    return new Response(JSON.stringify(playerTournament), { status: 201 });
  } catch (error) {
    console.error("❌ Fout in POST /api/player-tournament:", error);
    return new Response(
      JSON.stringify({ error: "Interne serverfout." }),
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
  const denied = await requireAdmin();
  if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const playerId = parseInt(searchParams.get("playerId"));
    const tournamentId = parseInt(searchParams.get("tournamentId"));

    if (!playerId || !tournamentId) {
      return new Response(JSON.stringify({ error: "playerId en tournamentId zijn verplicht." }), {
        status: 400,
      });
    }

    const teams = await prisma.team.count({
      where: { tournamentId, OR: [{ player1Id: playerId }, { player2Id: playerId }] },
    });
    if (teams > 0) {
      return new Response(
        JSON.stringify({ error: "Deze speler zit nog in een team. Verwijder eerst het team." }),
        { status: 409 }
      );
    }

    await prisma.playerTournament.deleteMany({
      where: {
        playerId,
        tournamentId,
      },
    });

    return new Response(JSON.stringify({ message: "Speler succesvol verwijderd uit toernooi." }), {
      status: 200,
    });
  } catch (error) {
    console.error("❌ Fout in DELETE /api/player-tournament:", error);
    return new Response(
      JSON.stringify({ error: "Interne serverfout bij verwijderen speler." }),
      { status: 500 }
    );
  }
}
