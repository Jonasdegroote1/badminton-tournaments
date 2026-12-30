import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { readInvite } from "@/lib/invite";
import RegisterForm from "@/components/RegisterForm";

export const dynamic = "force-dynamic";

// Alleen voor de allereerste account of met een geldige uitnodigingslink
export default async function RegisterPage({ searchParams }) {
  const { invite } = await searchParams;

  if (invite) {
    const email = readInvite(invite, process.env.NEXTAUTH_SECRET);
    const used = email && (await prisma.user.findUnique({ where: { email }, select: { id: true } }));
    if (email && !used) return <RegisterForm invite={invite} email={email} />;
    return (
      <main className="auth">
        <div className="card">
          <h1>Link niet geldig</h1>
          <p>{used ? "Met deze uitnodiging is al een account gemaakt." : "Deze uitnodiging is verlopen of onvolledig. Vraag een nieuwe link."}</p>
          <Link href="/auth/login">Naar inloggen</Link>
        </div>
      </main>
    );
  }

  if ((await prisma.user.count()) === 0) return <RegisterForm />;
  redirect((await requireAdmin()) ? "/auth/login" : "/dashboard/invite");
}
