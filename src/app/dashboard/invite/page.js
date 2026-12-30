"use client";
import { useState } from "react";
import { send } from "@/lib/api";
import { PageHeader, Field, attempt, notify } from "@/components/ui";

export default function InvitePage() {
  const [email, setEmail] = useState("");
  const [link, setLink] = useState("");

  const create = (event) => {
    event.preventDefault();
    attempt(async () => {
      const { token } = await send("POST", "/api/invite", { email });
      setLink(`${window.location.origin}/auth/register?invite=${token}`);
    });
  };

  const copy = () => attempt(() => navigator.clipboard.writeText(link), "Link gekopieerd");

  return (
    <>
      <PageHeader title="Iemand uitnodigen" subtitle="De persoon kiest zelf zijn wachtwoord" />
      <form className="card invite" onSubmit={create}>
        <Field label="E-mail van de persoon">
          <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setLink(""); }} required />
        </Field>
        <button className="btn primary">Maak uitnodigingslink</button>
        <p className="warn">Wie een account heeft, kan alles aanpassen en verwijderen. Nodig alleen medeorganisatoren uit.</p>
        {link && (
          <>
            <Field label="Stuur deze link door (7 dagen geldig, één keer te gebruiken)">
              <input readOnly value={link} onFocus={(e) => e.target.select()} />
            </Field>
            <button type="button" className="btn" onClick={copy}>Kopieer link</button>
          </>
        )}
      </form>
    </>
  );
}
