import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;


  const { searchParams } = new URL(request.url);
  const strengthId = searchParams.get('strengthId');
  const tournamentId = searchParams.get('tournamentId');

  try {
    const teams = await prisma.team.findMany({
      where: {
        strengthId: parseInt(strengthId),
        tournamentId: parseInt(tournamentId),
        pouleId: null,  // Alleen teams zonder poule
      },
      include: {
        player1: true,
        player2: true,
        strength: true,
        poule: true
      }
    });


    return new Response(JSON.stringify(teams), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching teams:", error);
    return new Response(JSON.stringify({ error: "Error fetching teams" }), {
      status: 500,
    });
  }
}

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;


  try {
    // Parse de request body
    const { player1Id, player2Id, strengthId, poolId, tournamentId } = await request.json();

    // Controleer of tournamentId aanwezig is
    if (!tournamentId) {
      return new Response(
        JSON.stringify({ error: "Tournament ID is required" }),
        { status: 400 }
      );
    }

    if (!player1Id || !strengthId || player1Id === player2Id) {
      return new Response(
        JSON.stringify({ error: "Kies twee verschillende spelers en een sterkte" }),
        { status: 400 }
      );
    }

    // Maak een nieuw team aan in de database
    const team = await prisma.team.create({
      data: {
        player1Id,
        player2Id,
        strengthId,
        pouleId: poolId || null,  // Als poolId niet aanwezig is, zet null
        tournamentId,  // Voeg tournamentId toe
      },
    });


    return new Response(JSON.stringify(team), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating team:", error);
    return new Response(
      JSON.stringify({ error: "Error creating team" }),
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;


  const { id, player1Id, player2Id, strengthId, poolId } = await request.json();

  try {
    const team = await prisma.team.update({
      where: { id },
      data: {
        player1Id,
        player2Id,
        strengthId,
        pouleId: poolId
      }
    });

    return new Response(JSON.stringify(team), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating team:", error);
    return new Response(JSON.stringify({ error: "Error updating team" }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {
  // Haal teamId op uit de URL queryparameter
  const url = new URL(request.url);
  const teamId = url.searchParams.get("teamId");

  if (!teamId || isNaN(teamId)) {
    return new Response(JSON.stringify({ error: "teamId is vereist en moet een geldig nummer zijn" }), { status: 400 });
  }

  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    // Zoek het team in de database
    const team = await prisma.team.findUnique({
      where: { id: parseInt(teamId) },
    });

    if (!team) {
      return new Response(JSON.stringify({ error: "Team niet gevonden" }), { status: 404 });
    }

    if (await prisma.teamsInMatch.count({ where: { teamId: team.id } })) {
      return new Response(
        JSON.stringify({ error: "Dit team heeft al wedstrijden. Genereer of verwijder die eerst." }),
        { status: 409 }
      );
    }

    // Verwijder het team uit de database
    const deletedTeam = await prisma.team.delete({
      where: { id: parseInt(teamId) },
    });

    return new Response(JSON.stringify({ message: "Team succesvol verwijderd", team: deletedTeam }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Fout bij het verwijderen van het team" }), {
      status: 500,
    });
  }
}
