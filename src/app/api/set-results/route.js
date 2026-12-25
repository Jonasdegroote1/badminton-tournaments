import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { NextResponse } from "next/server";


// GET: Haalt sets op van een match
export async function GET(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const matchId = searchParams.get("matchId");

  if (!matchId) {
    return NextResponse.json({ error: "matchId is vereist" }, { status: 400 });
  }

  const sets = await prisma.setResult.findMany({
    where: { matchId: parseInt(matchId) },
    orderBy: { setNumber: "asc" },
  });

  return NextResponse.json(sets);
}

// POST: Maakt sets aan
export async function POST(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const sets = await req.json();

    if (!Array.isArray(sets) || sets.length < 2 || sets.length > 3) {
      return new Response(JSON.stringify({ error: "Invalid number of sets. Must be 2 or 3 sets." }), { status: 400 });
    }

    const matchId = sets[0]?.matchId;
    const invalid = sets.some(
      (s, i) =>
        !Number.isInteger(s.matchId) ||
        s.matchId !== matchId ||
        s.setNumber !== i + 1 ||
        !Number.isInteger(s.team1Score) ||
        !Number.isInteger(s.team2Score) ||
        s.team1Score < 0 ||
        s.team2Score < 0 ||
        s.team1Score === s.team2Score
    );

    if (invalid) {
      return new Response(JSON.stringify({ error: "Ongeldige score: een set kan niet gelijk eindigen." }), { status: 400 });
    }

    const team1Sets = sets.filter((s) => s.team1Score > s.team2Score).length;
    if (team1Sets * 2 === sets.length) {
      return new Response(JSON.stringify({ error: "Bij 1-1 in sets moet er een derde set zijn." }), { status: 400 });
    }

    if (await prisma.setResult.count({ where: { matchId } })) {
      return new Response(JSON.stringify({ error: "Deze wedstrijd heeft al scores." }), { status: 409 });
    }

    await prisma.setResult.createMany({
      data: sets.map(({ matchId, setNumber, team1Score, team2Score }) => ({
        matchId,
        setNumber,
        team1Score,
        team2Score,
      })),
    });

    const inserted = await prisma.setResult.findMany({
      where: { matchId },
      orderBy: { setNumber: "asc" },
    });

    return new Response(JSON.stringify(inserted), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating results:", error);
    return new Response(JSON.stringify({ error: "Error creating results" }), {
      status: 500,
    });
  }
}

// PUT: Update een bestaand setresultaat
export async function PUT(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id, matchId, setNumber, team1Score, team2Score } = await req.json();

    const result = await prisma.setResult.update({
      where: { id },
      data: {
        matchId,
        setNumber,
        team1Score,
        team2Score,
      },
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating result:", error);
    return new Response(JSON.stringify({ error: "Error updating result" }), {
      status: 500,
    });
  }
}

// DELETE: Verwijdert een setresultaat
export async function DELETE(req) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await req.json();

    const result = await prisma.setResult.delete({
      where: { id },
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting result:", error);
    return new Response(JSON.stringify({ error: "Error deleting result" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
