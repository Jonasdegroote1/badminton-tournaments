"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Field, notify } from "@/components/ui";

export default function LoginPage() {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const result = await signIn("credentials", { ...form, redirect: false });
    if (result?.error) {
      notify(result.error, "error");
      setBusy(false);
    } else router.push("/dashboard");
  };

  return (
    <main className="auth">
      <form className="card" onSubmit={submit}>
        <h1>Inloggen</h1>
        <Field label="E-mail"><input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Wachtwoord"><input name="password" type="password" autoComplete="current-password" required /></Field>
        <button className="btn primary" disabled={busy}>{busy ? "Bezig..." : "Inloggen"}</button>
        <Link href="/">Bekijk de uitslagen</Link>
      </form>
    </main>
  );
}
