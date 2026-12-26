import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { route, body, text, fail } from "@/lib/route";

// Alleen de allereerste account mag zonder login; daarna enkel door een admin
export const POST = route(
  async (req) => {
    if ((await prisma.user.count()) > 0 && (await requireAdmin())) fail("Alleen een admin kan accounts aanmaken.", 403);

    const input = await body(req);
    const email = text(input.email, "E-mail");
    const password = text(input.password, "Wachtwoord");
    if (password.length < 8) fail("Kies een wachtwoord van minstens 8 tekens.");

    const user = await prisma.user.create({
      data: {
        email,
        password: await bcrypt.hash(password, 10),
        firstName: text(input.firstName, "Voornaam"),
        lastName: text(input.lastName, "Achternaam"),
        roleId: 1,
      },
    });
    return { id: user.id, email: user.email };
  },
  { isPublic: true }
);
