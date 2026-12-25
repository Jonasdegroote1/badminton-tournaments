import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const pouleId = searchParams.get("pouleId");

  if (!parseInt(pouleId)) {
    return new Response(JSON.stringify({ error: "pouleId is verplicht" }), { status: 400 });
  }

  try {
    const matches = await prisma.match.findMany({
      where: {
        pouleId: parseInt(pouleId), // Zorg ervoor dat de pouleId goed wordt gefilterd
      },
      include: {
        teams: {
          orderBy: { id: "asc" },
          include: {
            team: {
              include:{
                player1: true,
                player2: true,
              }
            }
          },
        },
        setResults: true,
      },
    });

    return new Response(JSON.stringify(matches), { status: 200 });
  } catch (error) {
    console.error("Error fetching matches:", error);
    return new Response(JSON.stringify({ error: "Failed to fetch matches" }), { status: 500 });
  }
}

export async function POST(request) {

  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { courtId, pouleId, team1Id, team2Id, status } = await request.json();

    const poule = await prisma.poule.findUnique({ where: { id: pouleId } });
    if (!poule) {
      return new Response(JSON.stringify({ error: "Poule niet gevonden" }), { status: 404 });
    }

    // Maak de Match aan in de database
    const match = await prisma.match.create({
      data: {
        courtId,
        pouleId,
        tournamentId: poule.tournamentId,
        status: status || "Scheduled", // Standaard status instellen
        teams: {
          create: [
            { team: { connect: { id: team1Id } } },
            { team: { connect: { id: team2Id } } },
          ],
        },
      },
      include: { teams: true }, // Zorg dat de teams worden teruggegeven
    });


    return new Response(JSON.stringify(match), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating match:", error);

    return new Response(JSON.stringify({ error: "Error creating match" }), {
      status: 500,
    });
  }
}

export async function PUT(request) {

  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id, status } = await request.json();

    // Update de status van de match in de database
    const match = await prisma.match.update({
      where: { id },
      data: { status },
    });


    return new Response(JSON.stringify(match), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating match:", error);

    return new Response(JSON.stringify({ error: "Error updating match" }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {

  const denied = await requireAdmin();
  if (denied) return denied;
    
  try {
    const { id } = await request.json();

    // Verwijder de match uit de database
    const match = await prisma.match.delete({ where: { id } });


    return new Response(JSON.stringify(match), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting match:", error);

    return new Response(JSON.stringify({ error: "Error deleting match" }), {
      status: 500,
    });
  }
}
