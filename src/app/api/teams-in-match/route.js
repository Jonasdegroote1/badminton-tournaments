import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

async function handle(label, action) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    return await action();
  } catch (error) {
    console.error(`Error ${label} team in match:`, error);
    return Response.json({ error: `Error ${label} team in match` }, { status: 500 });
  }
}

export async function GET() {
  return handle("fetching", async () => Response.json(await prisma.teamsInMatch.findMany()));
}

export async function POST(request) {
  return handle("creating", async () => {
    const { teamId, matchId } = await request.json();
    const created = await prisma.teamsInMatch.create({ data: { teamId, matchId } });
    return Response.json(created, { status: 201 });
  });
}

export async function PUT(request) {
  return handle("updating", async () => {
    const { id, teamId, matchId } = await request.json();
    return Response.json(await prisma.teamsInMatch.update({ where: { id }, data: { teamId, matchId } }));
  });
}

export async function DELETE(request) {
  return handle("deleting", async () => {
    const { id } = await request.json();
    await prisma.teamsInMatch.delete({ where: { id } });
    return new Response(null, { status: 204 });
  });
}
