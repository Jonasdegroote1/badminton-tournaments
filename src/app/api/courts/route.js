// app/api/courts/route.js
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;


  // Iedereen kan courts ophalen
  try {
    const courts = await prisma.court.findMany();

    return new Response(JSON.stringify(courts), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching courts:", error);
    return new Response(JSON.stringify({ error: "Error fetching courts" }), {
      status: 500,
    });
  }
}

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { name } = await request.json();

  try {
    const court = await prisma.court.create({
      data: { name },
    });

    return new Response(JSON.stringify(court), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating court:", error);
    return new Response(JSON.stringify({ error: "Error creating court" }), {
      status: 500,
    });
  }
}

export async function PUT(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  
  try {
    const { id, name} = await request.json();
    const court = await prisma.court.update({
      where: { id },
      data: { name },
    });

    return new Response(JSON.stringify(court), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating court:", error);
    return new Response(JSON.stringify({ error: "Error updating court" }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await request.json();

  try {
    const court = await prisma.court.delete({
      where: { id },
    });

    return new Response(JSON.stringify(court), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting court:", error);
    return new Response(JSON.stringify({ error: "Error deleting court" }), {
      status: 500,
    });
  }
}
