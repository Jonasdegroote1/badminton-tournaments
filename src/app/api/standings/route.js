import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const standings = await prisma.standing.findMany();


    return new Response(JSON.stringify(standings), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error fetching standings:', error);
    return new Response(JSON.stringify({ error: 'Error fetching standings' }), {
      status: 500,
    });
  }
}

export async function POST(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { pouleId, teamId, tournamentId, matchesPlayed, wins, losses, points, setsWon, setsLost } = await request.json();

    const standing = await prisma.standing.create({
      data: {
        pouleId,
        teamId,
        tournamentId,
        matchesPlayed: matchesPlayed || 0, // Standaardwaarde 0 als niet meegegeven
        wins: wins || 0,
        losses: losses || 0,
        points: points || 0,
        setsWon: setsWon || 0,
        setsLost: setsLost || 0,
      },
    });


    return new Response(JSON.stringify(standing), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating standing:", error);
    return new Response(JSON.stringify({ error: "Error creating standing" }), {
      status: 500,
    });
  }
}

export async function PUT(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id, pouleId, teamId, tournamentId, matchesPlayed, wins, losses, points, setsWon, setsLost } = await request.json();

    const standing = await prisma.standing.update({
      where: { id },
      data: {
        pouleId,
        teamId,
        tournamentId,
        matchesPlayed: matchesPlayed || 0, // Standaardwaarde 0 als niet meegegeven
        wins: wins || 0,
        losses: losses || 0,
        points: points || 0,
        setsWon: setsWon || 0,
        setsLost: setsLost || 0,
      },
    });


    return new Response(JSON.stringify(standing), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating standing:", error);
    return new Response(JSON.stringify({ error: "Error updating standing" }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await request.json();

    const standing = await prisma.standing.delete({
      where: { id },
    });


    return new Response(JSON.stringify(standing), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting standing:", error);
    return new Response(JSON.stringify({ error: "Error deleting standing" }), {
      status: 500,
    });
  }
}
