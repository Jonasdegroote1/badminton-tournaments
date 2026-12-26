import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(() => prisma.strength.findMany({ orderBy: { id: "asc" } }));
