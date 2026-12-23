import { useRef, useState } from "react";
import type { IconName } from "../../../components/Icon";
import type { Point, Reference } from "../../../types";
import { createDeck } from "../../search/deck";

export const ROUNDS = 10;

interface Round {
  query: string;
}

interface Options {
  placed: { has(id: string): boolean };
  onBurst(refs: Reference[], at: Point): void;
  onSpent(query: string): void;
}

const roundsOf = (rounds: Round[], query: string) => rounds.filter((round) => round.query === query).length;

export function useWand({ placed, onBurst, onSpent }: Options) {
  const decks = useRef(new Map<string, ReturnType<typeof createDeck>>());
  const [rounds, setRounds] = useState<Round[]>([]);
  const [waiting, setWaiting] = useState<Point[]>([]);
  const [notice, setNotice] = useState<{ icon: IconName; text: string } | null>(null);
  const latest = useRef({ placed, rounds });
  latest.current = { placed, rounds };

  const refill = () => {
    setRounds([]);
    setNotice(null);
  };

  const cast = async (query: string, at: Point) => {
    if (!query) return setNotice({ icon: "wand", text: "Type something to search" });
    const before = roundsOf(rounds, query);
    if (before >= ROUNDS) return setNotice({ icon: "wand", text: "No rounds left for this search" });

    const deal = decks.current.get(query) ?? createDeck(query, (id) => latest.current.placed.has(id));
    decks.current.set(query, deal);
    const round = { query };
    setRounds((current) => [...current, round]);
    setWaiting((current) => [...current, at]);
    setNotice(null);

    const refs = await deal().catch(() => null);
    if (refs?.length) onBurst(refs, at);
    else if (refs) setNotice({ icon: "wand", text: "No new images found" });
    else setNotice({ icon: "warning", text: "Couldn’t load images from Bing" });
    setWaiting((current) => current.filter((point) => point !== at));
    if (!refs?.length) setRounds((current) => current.filter((other) => other !== round));
    else if (before === ROUNDS - 1 && roundsOf(latest.current.rounds, query) === ROUNDS) onSpent(query);
  };

  return {
    cast,
    refill,
    used: (query: string) => roundsOf(rounds, query),
    waiting,
    notice,
    dismissNotice: () => setNotice(null),
  };
}
