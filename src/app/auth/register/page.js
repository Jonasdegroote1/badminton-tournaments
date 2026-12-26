"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field, attempt } from "@/components/ui";
import { send } from "@/lib/api";

export default function RegisterPage() {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const ok = await attempt(() => send("POST", "/api/auth/register", form), "Account aangemaakt");
    setBusy(false);
    if (ok) router.push("/auth/login");
  };

  return (
    <main className="auth">
      <form className="card" onSubmit={submit}>
        <h1>Account aanmaken</h1>
        <Field label="Voornaam"><input name="firstName" required /></Field>
        <Field label="Achternaam"><input name="lastName" required /></Field>
        <Field label="E-mail"><input name="email" type="email" required /></Field>
        <Field label="Wachtwoord (minstens 8 tekens)"><input name="password" type="password" minLength={8} required /></Field>
        <button className="btn primary" disabled={busy}>{busy ? "Bezig..." : "Registreren"}</button>
        <Link href="/auth/login">Terug naar inloggen</Link>
      </form>
    </main>
  );
}
