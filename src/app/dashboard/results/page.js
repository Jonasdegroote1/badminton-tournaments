"use client";
import WithTournament from "@/components/WithTournament";
import Results from "@/components/Results";
import { PageHeader } from "@/components/ui";

function ResultsForTournament({ tournament }) {
  return (
    <>
      <PageHeader title="Resultaten" subtitle={tournament.name} />
      <Results tournament={tournament} />
    </>
  );
}

export default function ResultsPage() {
  return <WithTournament>{ResultsForTournament}</WithTournament>;
}
