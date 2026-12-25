// app/api/auth/register/route.js

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function POST(req) {
  // Alleen de allereerste account mag zonder login; daarna enkel door een admin
  if ((await prisma.user.count()) > 0) {
    const denied = await requireAdmin();
    if (denied) return denied;
  }

  const { email, password, firstName, lastName } = await req.json();

  if (!email || !password || !firstName || !lastName) {
    return new Response(JSON.stringify({ message: "Alle velden zijn verplicht" }), { status: 400 });
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return new Response(JSON.stringify({ message: "Gebruiker bestaat al" }), { status: 409 });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, password: hashedPassword, firstName, lastName, roleId: 1 },
  });

  return new Response(JSON.stringify({ id: user.id, email: user.email }), { status: 201 });
}
