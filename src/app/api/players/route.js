import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const tournamentId = parseInt(searchParams.get("tournamentId"));

  if (isNaN(tournamentId)) {
    return new Response(
      JSON.stringify({ error: "Ongeldig tournamentId" }),
      { 
        status: 400, 
        headers: { "Content-Type": "application/json" } 
      }
    );
  }

  try {
    const players = await prisma.player.findMany({
      where: {
        playerTournaments: {
          some: {
            tournamentId: tournamentId,
          },
        },
      },
      include: { 
        club: true // club info ophalen
      },
    });


    return new Response(JSON.stringify(players), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching players:", error);
    return new Response(JSON.stringify({ error: "Error fetching players" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { firstName, lastName, clubId, mail, phone } = await request.json();

  try {
    const data = {
      firstName,
      lastName,
      ...(clubId ? { clubId } : {}),
      ...(mail ? { mail } : {}),
      ...(phone ? { phone } : {}),
    };

    const player = await prisma.player.create({ data });


    return new Response(JSON.stringify(player), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error creating player:', error);
    return new Response(JSON.stringify({ error: 'Error creating player' }), {
      status: 500,
    });
  }
}


export async function PUT(request) {

  const denied = await requireAdmin();
  if (denied) return denied;
  
  const { id, firstName, lastName, clubId } = await request.json();

  try {
    const player = await prisma.player.update({
      where: { id },
      data: { firstName, lastName, clubId },
    });


    return new Response(JSON.stringify(player), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error updating player:', error);
    return new Response(JSON.stringify({ error: 'Error updating player' }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {

  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await request.json();

  try {
    const player = await prisma.player.delete({
      where: { id },
    });


    return new Response(JSON.stringify(player), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error deleting player:', error);
    return new Response(JSON.stringify({ error: 'Error deleting player' }), {
      status: 500,
    });
  }
}
