import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(() => prisma.court.findMany({ orderBy: { id: "asc" } }), { isPublic: true });
