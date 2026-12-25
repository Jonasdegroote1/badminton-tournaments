import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions = {
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email en wachtwoord zijn vereist");
        }

        const user = await prisma.user.findUnique({ where: { email: credentials.email } });
        // Dezelfde melding in beide gevallen, zodat niemand kan raden welke e-mails bestaan
        if (!user || !(await bcrypt.compare(credentials.password, user.password))) {
          throw new Error("Ongeldige email of wachtwoord");
        }

        return { id: user.id, email: user.email, roleId: user.roleId };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async session({ session, token }) {
      const user = await prisma.user.findUnique({
        where: { id: token.id },
        select: { roleId: true, firstName: true },
      });

      session.user.roleId = user?.roleId || 0;
      session.user.firstName = user?.firstName || "Gast";
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.roleId = user.roleId; // nodig voor de middleware
      }
      return token;
    },
  },
  pages: {
    signIn: "/auth/login",
  },
};

// Geeft een foutresponse terug als de gebruiker geen admin is, anders null
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) return Response.json({ error: "Niet ingelogd" }, { status: 401 });
  if (session.user.roleId !== 1) return Response.json({ error: "Forbidden" }, { status: 403 });
  return null;
}
