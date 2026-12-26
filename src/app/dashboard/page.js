"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR, { mutate } from "swr";
import { send, fetcher } from "@/lib/api";
import { useTournament, formatDate, sessionName } from "@/lib/tournament";
import { PageHeader, FormModal, Field, Empty, attempt } from "@/components/ui";

function Stats({ tournament }) {
  const { data: players } = useSWR(`/api/players?tournamentId=${tournament.id}`, fetcher);
  const { data: teams } = useSWR(`/api/teams?tournamentId=${tournament.id}`, fetcher);
  const { data: matches } = useSWR(`/api/matches?tournamentId=${tournament.id}`, fetcher);
  const stats = [
    ["/dashboard/players", "Spelers", players?.length],
    ["/dashboard/teams", "Teams", teams?.length],
    ["/dashboard/poules", "Teams zonder poule", teams?.filter((t) => !t.pouleId).length],
    ["/dashboard/matches", "Gespeelde wedstrijden", matches && `${matches.filter((m) => m.status === "Played").length} / ${matches.length}`],
  ];
  return (
    <div className="stats">
      {stats.map(([href, label, value]) => (
        <Link key={label} href={href} className="card stat">
          <strong>{value ?? "…"}</strong>
          <span className="muted">{label}</span>
        </Link>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { tournaments, tournament, select } = useTournament();
  const [form, setForm] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async () => {
    const saved = await send(form.id ? "PUT" : "POST", "/api/tournaments", form);
    await mutate("/api/tournaments");
    select(saved.id);
  };

  const remove = (t) => {
    if (!window.confirm(`"${t.name}" verwijderen? Alle teams, poules, wedstrijden en scores van dit toernooi verdwijnen. Spelers blijven bestaan.`)) return;
    attempt(async () => {
      await send("DELETE", `/api/tournaments?id=${t.id}`);
      await mutate("/api/tournaments");
    }, "Toernooi verwijderd");
  };

  return (
    <>
      <PageHeader title="Overzicht" subtitle={tournament && `${tournament.name} · ${formatDate(tournament.date)}`}>
        <button className="btn primary" onClick={() => setForm({ name: "", date: "", session: "VM" })}>+ Toernooi</button>
      </PageHeader>

      {tournament && <Stats tournament={tournament} />}

      {tournaments.length === 0 ? (
        <Empty>Maak je eerste toernooi aan.</Empty>
      ) : (
        <section className="card table-wrap">
          <table className="stack">
            <thead><tr><th>Toernooi</th><th>Datum</th><th>Moment</th><th></th></tr></thead>
            <tbody>
              {tournaments.map((t) => (
                <tr key={t.id} className={t.id === tournament?.id ? "selected" : ""}>
                  <td><button className="link" onClick={() => select(t.id)}>{t.name}</button></td>
                  <td>{formatDate(t.date)}</td>
                  <td>{sessionName(t.session)}</td>
                  <td className="row-actions">
                    <a className="btn small" href={`/api/export?tournamentId=${t.id}`} download>Back-up</a>
                    <button className="btn small" onClick={() => setForm(t)}>Bewerken</button>
                    <button className="btn small danger" onClick={() => remove(t)}>Verwijderen</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {form && (
        <FormModal title={form.id ? "Toernooi bewerken" : "Nieuw toernooi"} onClose={() => setForm(null)} onSubmit={save}>
          <Field label="Naam"><input value={form.name} onChange={set("name")} required autoFocus /></Field>
          <Field label="Datum"><input type="date" value={form.date} onChange={set("date")} required /></Field>
          <Field label="Moment">
            <select value={form.session} onChange={set("session")}>
              <option value="VM">Voormiddag</option>
              <option value="NM">Namiddag</option>
            </select>
          </Field>
        </FormModal>
      )}
    </>
  );
}
