"use client";
import { useEffect } from "react";
import useSWR from "swr";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { fetcher } from "@/lib/api";

// Alleen het id wordt bewaard (ook na herladen); de rest komt altijd vers van de server
const useSelection = create(
  persist((set) => ({ selectedId: null, select: (selectedId) => set({ selectedId }) }), { name: "tournament" })
);

export function useTournament() {
  const { data: tournaments, error } = useSWR("/api/tournaments", fetcher);
  const { selectedId, select } = useSelection();
  const tournament = tournaments?.find((t) => t.id === selectedId) || null;

  // Standaard het eerstvolgende toernooi (of anders het laatste)
  useEffect(() => {
    if (!tournaments?.length || tournament) return;
    const today = new Date().toLocaleDateString("sv-SE");
    select((tournaments.find((t) => t.date >= today) || tournaments[tournaments.length - 1]).id);
  }, [tournaments, tournament, select]);

  return { tournaments: tournaments || [], tournament, select, error, loading: !tournaments && !error };
}

export const formatDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric" });

export const sessionName = (session) => (session === "VM" ? "Voormiddag" : "Namiddag");
