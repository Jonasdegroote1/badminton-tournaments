import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {

  // Iedereen kan tournaments ophalen
  try {
    const tournaments = await prisma.tournament.findMany();

    return new Response(JSON.stringify(tournaments), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching tournaments:", error);
    return new Response(JSON.stringify({ error: "Error fetching tournaments" }), {
      status: 500,
    });
  }
}

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { name, date, session: tournamentSession } = await request.json(); // Fix variable name for the tournament session

  try {
    // Create the tournament in the database
    const tournament = await prisma.tournament.create({
      data: { name, date, session: tournamentSession },
    });

    return new Response(JSON.stringify(tournament), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating tournament:", error);
    return new Response(JSON.stringify({ error: "Error creating tournament" }), {
      status: 500,
    });
  }
}