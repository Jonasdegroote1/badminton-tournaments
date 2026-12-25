// src/app/api/available-players/route.js
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const tournamentId = parseInt(searchParams.get("tournamentId"));


  if (isNaN(tournamentId)) {
    return new Response(JSON.stringify({ error: "Ongeldig tournamentId" }), { status: 400 });
  }

  try {
    const players = await prisma.player.findMany({
      where: {
        playerTournaments: {
          none: { tournamentId: tournamentId },
        },
      },
      include: { club: true },
    });


    return new Response(JSON.stringify(players), { status: 200 });
  } catch (error) {
    console.error("Prisma error detail:", error);
    return new Response(
      JSON.stringify({ error: "Error fetching players" }),
      { status: 500 }
    );
  }
}
