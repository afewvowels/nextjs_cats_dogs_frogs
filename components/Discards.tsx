"use client";
import { useEffect, useRef } from "react";
import type { Player } from "@/lib/game/engine";
import EinkCard from "./EinkCard";

export const count = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

export const PileIcon = () => (
  <svg viewBox="0 0 26 26" className="pile-icon" aria-hidden="true">
    <g fill="var(--paper)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
      <rect x="6" y="4" width="13" height="18" rx="2" transform="rotate(-16 12 13)" />
      <rect x="7" y="4" width="13" height="18" rx="2" transform="rotate(12 13 13)" />
    </g>
  </svg>
);

/** A look through one player's used cards, newest first. */
export default function Discards({ player, owner, onClose }: { player: Player; owner: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); ref.current?.scrollTo(0, 0); }, []);
  const pile = player.discard, left = player.deck.length;
  return (
    <dialog ref={ref} className="sheet discards" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="discards-title">
      <h2 id="discards-title">{owner} discards</h2>
      <p>{pile.length
        ? `${count(pile.length)}, newest first. They get shuffled back in when the deck runs out, and it has ${count(left)} left.`
        : "Nothing here yet. Used, swapped and beaten cards land here, then get shuffled back in when the deck runs out."}</p>
      {pile.length ? <ul>{pile.map((card, i) => <li key={i}><EinkCard faction={player.faction} face={{ card }} /></li>).reverse()}</ul> : null}
      <button type="button" className="go" onClick={() => ref.current?.close()}>Close</button>
    </dialog>
  );
}
