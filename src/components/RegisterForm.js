"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field, attempt } from "@/components/ui";
import { send } from "@/lib/api";

// Voor de allereerste account, of voor iemand met een uitnodiging (dan ligt het e-mailadres vast)
export default function RegisterForm({ invite, email }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const form = { ...Object.fromEntries(new FormData(e.currentTarget)), invite };
    const ok = await attempt(() => send("POST", "/api/auth/register", form), "Account aangemaakt");
    setBusy(false);
    if (ok) router.push("/auth/login");
  };

  return (
    <main className="auth">
      <form className="card" onSubmit={submit}>
        <h1>{invite ? "Account aanmaken" : "Eerste account aanmaken"}</h1>
        <Field label="Voornaam"><input name="firstName" required /></Field>
        <Field label="Achternaam"><input name="lastName" required /></Field>
        <Field label="E-mail"><input name="email" type="email" autoComplete="username" defaultValue={email} readOnly={Boolean(email)} required /></Field>
        <Field label="Wachtwoord (minstens 8 tekens)"><input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
        <button className="btn primary" disabled={busy}>{busy ? "Bezig..." : "Registreren"}</button>
        <Link href="/auth/login">Terug naar inloggen</Link>
      </form>
    </main>
  );
}
