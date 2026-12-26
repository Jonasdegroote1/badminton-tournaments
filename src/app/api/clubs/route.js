import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(() => prisma.club.findMany({ orderBy: { id: "asc" } }));
