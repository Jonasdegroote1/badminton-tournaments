import { prisma } from "@/lib/prisma";
import { route, body, text, fail } from "@/lib/route";
import { createInvite } from "@/lib/invite";

// Alleen voor admins
export const POST = route(async (req) => {
  const email = text((await body(req)).email, "E-mail");
  if (await prisma.user.findUnique({ where: { email } })) fail("Er is al een account met dit e-mailadres.", 409);
  return { token: createInvite(email, process.env.NEXTAUTH_SECRET) };
});
