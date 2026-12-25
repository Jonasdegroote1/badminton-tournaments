// app/api/poules/route.js
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
// Publieke route: nooit mail of telefoon meesturen
const playerName = { select: { id: true, firstName: true, lastName: true } };

export async function GET(req) {
  try {
    const url = new URL(req.url);
    const tournamentId = url.searchParams.get("tournamentId");

    if (!tournamentId) {
      return new Response(JSON.stringify({ error: "Geen tournamentId opgegeven" }), { status: 400 });
    }

    const poules = await prisma.poule.findMany({
      where: { tournamentId: parseInt(tournamentId) },
      include: {
        strength: true,
        teams: {
          include: {
            player1: playerName,
            player2: playerName,
            strength: true,
            poule: true,
          },
        },
        matches: {
          include: {
            setResults: true,
            teams: {
              orderBy: { id: "asc" }, // team1/team2 moet overeenkomen met de setscores
              include: {
                team: {
                  include: {
                    player1: playerName,
                    player2: playerName,
                  },
                },
              },
            },
          },
        },
      },
    });


    return new Response(JSON.stringify(poules), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching poules:", error);
    return new Response(JSON.stringify({ error: "Error fetching poules" }), { status: 500 });
  }
}


// app/api/poules/route.js
export async function DELETE(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await req.json(); // Gebruik await om de JSON-data van de body te verkrijgen

  try {
    // Eerst wedstrijden en standen weg, teams blijven bestaan (zonder poule)
    const [, , , poule] = await prisma.$transaction([
      prisma.match.deleteMany({ where: { pouleId: id } }),
      prisma.standing.deleteMany({ where: { pouleId: id } }),
      prisma.team.updateMany({ where: { pouleId: id }, data: { pouleId: null } }),
      prisma.poule.delete({ where: { id } }),
    ]);
    return new Response(JSON.stringify(poule), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting poule:", error);
    return new Response(JSON.stringify({ error: "Error deleting poule" }), {
      status: 500,
    });
  }
}

export async function POST(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { name, tournamentId, strengthId } = await req.json(); // Verkrijg de JSON-gegevens van de body

    // Controleer of alle velden aanwezig zijn
    if (!name || !tournamentId || !strengthId) {
      return new Response(
        JSON.stringify({ error: "Name, tournamentId and strengthId are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Maak een nieuwe poule aan
    const poule = await prisma.poule.create({
      data: {
        name,
        tournamentId,
        strengthId,
      },
      include: { strength: true, teams: true },
    });

    // Retourneer de nieuwe poule met status 201
    return new Response(JSON.stringify(poule), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating poule:", error);
    return new Response(
      JSON.stringify({ error: "Error creating poule" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

