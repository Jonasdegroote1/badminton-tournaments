import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;


  try {
    const clubs = await prisma.club.findMany();

    return new Response(JSON.stringify(clubs), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching clubs:", error);
    return new Response(JSON.stringify({ error: "Error fetching clubs" }), {
      status: 500,
    });
  }
}

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { name } = await request.json();

  try {
    const club = await prisma.club.create({
      data: { name },
    });

    return new Response(JSON.stringify(club), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating club:", error);
    return new Response(JSON.stringify({ error: "Error creating club" }), {
      status: 500,
    });
  }
}

export async function PUT(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id, name } = await request.json();

  try {
    const club = await prisma.club.update({
      where: { id },
      data: { name },
    });

    return new Response(JSON.stringify(club), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating club:", error);
    return new Response(JSON.stringify({ error: "Error updating club" }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {

  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await request.json();

  try {
    const club = await prisma.club.delete({ where: { id } });

    return new Response(JSON.stringify(club), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting club:", error);
    return new Response(JSON.stringify({ error: "Error deleting club" }), {
      status: 500,
    });
  }
}