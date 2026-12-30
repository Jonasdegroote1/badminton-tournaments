import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { route, body, text, fail } from "@/lib/route";
import { readInvite } from "@/lib/invite";

// Zonder login: enkel de allereerste account, of met een geldige uitnodiging
export const POST = route(
  async (req) => {
    const input = await body(req);
    // bij een uitnodiging telt alleen het e-mailadres uit de link
    const invited = readInvite(input.invite, process.env.NEXTAUTH_SECRET);
    if (!invited && (await prisma.user.count()) > 0 && (await requireAdmin())) fail("Je hebt een uitnodiging nodig om een account aan te maken.", 403);

    const email = invited || text(input.email, "E-mail");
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
