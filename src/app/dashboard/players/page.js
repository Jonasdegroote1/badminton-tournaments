"use client";
import { useState } from "react";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import WithTournament from "@/components/WithTournament";
import { PageHeader, FormModal, Field, Empty, Loading, attempt } from "@/components/ui";

const fullName = (p) => `${p.firstName} ${p.lastName}`;
const matchesSearch = (p, search) =>
  `${fullName(p)} ${p.mail || ""} ${p.club?.name || ""}`.toLowerCase().includes(search.toLowerCase());

function Players({ tournament }) {
  const { data: players, mutate } = useSWR(`/api/players?tournamentId=${tournament.id}`, fetcher);
  const { data: everyone = [], mutate: mutateAll } = useSWR("/api/players", fetcher);
  const { data: clubs = [] } = useSWR("/api/clubs", fetcher);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null);
  const [adding, setAdding] = useState(null);

  if (!players) return <Loading />;

  const reload = () => Promise.all([mutate(), mutateAll()]);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const inTournament = new Set(players.map((p) => p.id));
  const available = everyone.filter((p) => !inTournament.has(p.id));

  const save = async () => {
    const data = { ...form, clubId: Number(form.clubId) || null };
    await send(form.id ? "PUT" : "POST", "/api/players", form.id ? data : { ...data, tournamentId: tournament.id });
    await reload();
  };

  const act = (message, request, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    attempt(async () => {
      await request();
      await reload();
    }, message);
  };

  const rows = players.filter((p) => matchesSearch(p, search));

  return (
    <>
      <PageHeader title="Spelers" subtitle={`${players.length} in dit toernooi`}>
        {available.length > 0 && (
          <button className="btn" onClick={() => setAdding("")}>Bestaande toevoegen</button>
        )}
        <button className="btn primary" onClick={() => setForm({ firstName: "", lastName: "", clubId: "", mail: "", phone: "" })}>+ Nieuwe speler</button>
      </PageHeader>

      <input className="search" type="search" placeholder="Zoek op naam, e-mail of club" value={search} onChange={(e) => setSearch(e.target.value)} />

      {rows.length === 0 ? (
        <Empty>Geen spelers gevonden.</Empty>
      ) : (
        <section className="card table-wrap">
          <table className="stack">
            <thead><tr><th>Naam</th><th>Club</th><th>E-mail</th><th>Gsm</th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{fullName(p)}</td>
                  <td>{p.club?.name || "–"}</td>
                  <td>{p.mail || "–"}</td>
                  <td>{p.phone || "–"}</td>
                  <td className="row-actions">
                    <button className="btn small" onClick={() => setForm({ ...p, clubId: p.clubId || "", mail: p.mail || "", phone: p.phone || "" })}>Bewerken</button>
                    <button className="btn small" onClick={() => act("Uit toernooi gehaald", () => send("DELETE", `/api/player-tournament?playerId=${p.id}&tournamentId=${tournament.id}`), `${fullName(p)} uit dit toernooi halen?`)}>Uit toernooi</button>
                    <button className="btn small danger" onClick={() => act("Speler verwijderd", () => send("DELETE", `/api/players?id=${p.id}`), `${fullName(p)} definitief verwijderen uit alle toernooien?`)}>Verwijderen</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {form && (
        <FormModal title={form.id ? "Speler bewerken" : "Nieuwe speler"} onClose={() => setForm(null)} onSubmit={save}>
          <Field label="Voornaam"><input value={form.firstName} onChange={set("firstName")} required autoFocus /></Field>
          <Field label="Achternaam"><input value={form.lastName} onChange={set("lastName")} required /></Field>
          <Field label="Club">
            <select value={form.clubId} onChange={set("clubId")}>
              <option value="">Geen club</option>
              {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="E-mail"><input type="email" value={form.mail} onChange={set("mail")} /></Field>
          <Field label="Gsm"><input type="tel" value={form.phone} onChange={set("phone")} /></Field>
        </FormModal>
      )}

      {adding !== null && (
        <FormModal
          title="Speler toevoegen aan toernooi"
          submitLabel="Toevoegen"
          onClose={() => setAdding(null)}
          onSubmit={async () => {
            await send("POST", "/api/player-tournament", { playerId: Number(adding), tournamentId: tournament.id });
            await reload();
          }}
        >
          <Field label="Speler">
            <select value={adding} onChange={(e) => setAdding(e.target.value)} required>
              <option value="">Kies een speler</option>
              {available.map((p) => <option key={p.id} value={p.id}>{fullName(p)}</option>)}
            </select>
          </Field>
        </FormModal>
      )}
    </>
  );
}

export default function PlayersPage() {
  return <WithTournament>{Players}</WithTournament>;
}
