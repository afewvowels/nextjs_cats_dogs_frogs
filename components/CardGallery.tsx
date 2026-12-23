"use client";
import { useEffect, useRef, useState } from "react";
import { CARDS, FACTIONS, FACTION_IDS, type CardDef } from "@/lib/game/cards";
import EinkCard from "./EinkCard";

const ORDER = FACTION_IDS.flatMap((f) => CARDS.filter((c) => c.faction === f));
/** Plain creatures already carry their flavor text on the card itself. */
const caption = (c: CardDef) => (c.keyword || c.text ? c.flavor : null);

/** Every card by faction. Picking one opens it large. */
export default function CardGallery() {
  const [open, setOpen] = useState<number | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open !== null && !box.current?.open) box.current?.showModal(); }, [open]);
  const step = (by: number) => setOpen((n) => (n === null ? n : (n + by + ORDER.length) % ORDER.length));
  const card = open === null ? null : ORDER[open];

  return (
    <>
      {FACTION_IDS.map((f) => (
        <section key={f} id={f} aria-labelledby={`${f}-title`}>
          <div className="faction-head"><h2 id={`${f}-title`}>{FACTIONS[f].name}</h2><p>{FACTIONS[f].style}</p></div>
          <ul>
            {ORDER.map((c, i) => c.faction !== f ? null : (
              <li key={c.id}>
                <button type="button" className="card-open" onClick={() => setOpen(i)} aria-label={`${c.name}: see it large`}><EinkCard faction={f} face={{ card: c.id }} /></button>
                {caption(c) ? <p>{caption(c)}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <dialog ref={box} className="lightbox" aria-label={card?.name} onClose={() => setOpen(null)}
        onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .shell")) box.current?.close(); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
        {card ? (
          <>
            <div className="big-card"><EinkCard faction={card.faction} face={{ card: card.id }} /></div>
            <p>{caption(card)}</p>
            <div className="lightbox-nav">
              <button type="button" className="go" onClick={() => step(-1)}>Previous</button>
              <button type="button" className="go" onClick={() => box.current?.close()}>Close</button>
              <button type="button" className="go" onClick={() => step(1)}>Next</button>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
