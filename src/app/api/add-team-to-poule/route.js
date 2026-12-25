// src/app/api/add-team-to-poule/route.js
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function PUT(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { teamId, pouleId } = await req.json(); // Haal teamId en pouleId uit de request body

    if (!teamId || !pouleId) {
      return new Response("Team ID en Poule ID zijn verplicht.", { status: 400 });
    }

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    const poule = await prisma.poule.findUnique({ where: { id: pouleId } });
    if (!team || !poule || team.tournamentId !== poule.tournamentId) {
      return new Response("Team en poule horen niet bij hetzelfde toernooi.", { status: 400 });
    }

    // Voeg het team toe aan de poule door de juiste koppeling in de database te maken
    const updatedTeam = await prisma.team.update({
      where: {
        id: teamId,
      },
      data: {
        pouleId: pouleId, // Koppel het team aan de poule
      },
    });

    // Retourneer het bijgewerkte team als response
    return new Response(JSON.stringify(updatedTeam), { status: 200 });
  } catch (error) {
    console.error("Error adding team to poule:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}
