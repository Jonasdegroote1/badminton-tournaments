import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(request) {
  const denied = await requireAdmin();
  if (denied) return denied;


  try {
    const strengths = await prisma.strength.findMany();

    return new Response(JSON.stringify(strengths), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching strengths:", error);
    return new Response(JSON.stringify({ error: "Error fetching strengths" }), {
      status: 500,
    });
  }
}

export async function POST(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;


  const { name } = await request.json();

  try {
    const strength = await prisma.strength.create({
      data: {
        name
      }
    });

    return new Response(JSON.stringify(strength), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error creating strength:", error);
    return new Response(JSON.stringify({ error: "Error creating strength" }), {
      status: 500,
    });
  }
}

export async function PUT(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;


  const { id, name } = await request.json();

  try {
    const strength = await prisma.strength.update({
      where: { id },
      data: { name }
    });

    return new Response(JSON.stringify(strength), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error updating strength:", error);
    return new Response(JSON.stringify({ error: "Error updating strength" }), {
      status: 500,
    });
  }
}

export async function DELETE(request) {
  
  const denied = await requireAdmin();
  if (denied) return denied;


  const { id } = await request.json();

  try {
    const strength = await prisma.strength.delete({
      where: { id }
    });

    return new Response(JSON.stringify(strength), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting strength:", error);
    return new Response(JSON.stringify({ error: "Error deleting strength" }), {
      status: 500,
    });
  }
}