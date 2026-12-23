"use client";
import { useEffect, useRef, useState } from "react";
import { CARD, KEYWORDS, type Faction } from "@/lib/game/cards";
import CardArt from "./CardArt";

export interface Face {
  card: string | null;
  attack?: number;
  defense?: number;
  maxDefense?: number;
  status?: string;
  /** Powers added by buffs. */
  extra?: string;
  /** Shown on a blank screen. */
  note?: string;
}

const kindName = { creature: "Creature", ability: "Ability", buff: "Buff" } as const;

export function cardText(id: string) {
  const d = CARD[id];
  if (d.text) return d.text;
  return d.keyword ? `${KEYWORDS[d.keyword].name}: ${KEYWORDS[d.keyword].text}` : "";
}

/** The front of one e-ink card: a printed shell around a black and white screen. */
export default function EinkCard({ faction, face }: { faction: Faction; face: Face }) {
  const d = face.card ? CARD[face.card] : null;
  // When the picture changes the whole panel flashes, and a little of the old one lingers.
  const prev = useRef(face.card);
  const [ghost, setGhost] = useState<string | null>(null);
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    if (prev.current === face.card) return;
    setGhost(prev.current);
    setFlash((n) => n + 1);
    prev.current = face.card;
  }, [face.card]);

  const defense = face.defense ?? d?.defense ?? 0;
  const hurt = defense < (face.maxDefense ?? d?.defense ?? 0);
  return (
    <span className={`shell ${faction}`}>
      <span className="screen">
        {d ? (
          <>
            <span className="card-name">{d.name}</span>
            <CardArt id={d.id} className="card-art" />
            <span className="card-text">
              {d.keyword ? <><b>{KEYWORDS[d.keyword].name}</b><span className="long"> {KEYWORDS[d.keyword].text}</span></> : null}
              {d.text ? <span className="long">{d.text}</span> : null}
              {!d.keyword && !d.text ? <span className="long flavor">{d.flavor}</span> : null}
              {face.extra ? <b> {face.extra}</b> : null}
            </span>
            <span className="card-foot">
              {d.kind === "creature" ? (
                <>
                  <span className="stat"><Claw />{face.attack ?? d.attack}</span>
                  <span className={face.status ? "status on" : "status"}>{face.status}</span>
                  <span className={hurt ? "stat hurt" : "stat"}>{defense}<Shield /></span>
                </>
              ) : <span className="kind">{kindName[d.kind]}</span>}
            </span>
          </>
        ) : <span className="blank-note">{face.note}</span>}
        {ghost ? <CardArt key={ghost} id={ghost} className="card-art ghost" /> : null}
        {flash ? <span key={flash} className="flash" /> : null}
      </span>
    </span>
  );
}

const Claw = () => <svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1c2 4 2 8 0 12M5 0c2 5 2 9 0 14M9 1c2 4 2 8 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const Shield = () => <svg viewBox="0 0 12 14" aria-hidden="true"><path d="M6 0 12 2v5c0 4-3 6-6 7-3-1-6-3-6-7V2z" fill="currentColor" /></svg>;
