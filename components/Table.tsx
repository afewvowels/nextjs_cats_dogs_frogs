"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CARD, FACTIONS, KEYWORDS, type Faction } from "@/lib/game/cards";
import {
  apply, attackOf, defenseLeft, has, inPlay, isCreature, legalActions, maxDefense, newGame, other, sameWhere,
  type Action, type GameEvent, type Side, type Slot, type State, type Where,
} from "@/lib/game/engine";
import { choose, type Level } from "@/lib/game/ai";
import { describe, type Names } from "@/lib/describe";
import Discards, { count, PileIcon } from "./Discards";
import EinkCard, { cardText, type Face } from "./EinkCard";

export interface Match { mode: "play" | "watch"; near: Faction; far: Faction; level: Level; seed: number }

const NEAR: Side = 0;
const key = (w: Where) => `${w.side}-${w.slot}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function Table({ match, onExit, onAgain }: { match: Match; onExit: () => void; onAgain: () => void }) {
  const watch = match.mode === "watch";
  const [st, setSt] = useState<State>(() => newGame(match.near, match.far, match.seed, (match.seed & 1) as Side));
  const [sel, setSel] = useState<number | "deck" | null>(null);
  const [hover, setHover] = useState<Where | null>(null);
  const [peek, setPeek] = useState<Where | null>(null);
  const [pile, setPile] = useState<Side | null>(null);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [pops, setPops] = useState<{ id: number; at: string; text: string; good: boolean }[]>([]);
  const [log, setLog] = useState<{ id: number; side: Side; text: string }[]>([]);
  const els = useRef<Record<string, HTMLElement | null>>({});
  const before = useRef<{ zones: string[]; rects: Record<string, DOMRect> } | null>(null);
  const nextId = useRef(1), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const names = useMemo<[Names, Names]>(() => {
    const same = match.near === match.far;
    const label = (f: Faction, where: string) => (same ? `${where} ${f}` : FACTIONS[f].name);
    if (!watch) return [{ you: true, plural: true, name: "You", owner: "your" }, { you: false, plural: false, name: "Computer", owner: "the computer's" }];
    return [match.near, match.far].map((f, i) => {
      const name = label(f, i ? "Far" : "Near");
      return { you: false, plural: true, name: `The ${name.toLowerCase()}`, owner: `the ${name.toLowerCase()}'` };
    }) as [Names, Names];
  }, [match, watch]);

  const yours = !watch && st.turn === NEAR && st.winner === null;
  const moves = useMemo(() => (yours && !busy ? legalActions(st) : []), [st, yours, busy]);

  const run = useCallback(async (a: Action) => {
    setBusy(true); setSel(null); setPeek(null);
    const pace = watch ? speed : 1;
    const { state, events } = apply(st, a);
    // The two cards tap together before anything changes.
    if ((a.type === "attack" || a.type === "use") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const from = els.current[key({ side: st.turn, slot: a.slot })], to = els.current[key(a.at)];
      if (from && to && from !== to) {
        const f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
        const dx = t.left + t.width / 2 - f.left - f.width / 2, dy = t.top + t.height / 2 - f.top - f.height / 2;
        const gap = Math.max(0.35, 1 - (f.height * 0.62) / Math.max(1, Math.hypot(dx, dy)));
        from.style.zIndex = "5";
        const anim = from.animate(
          [{ translate: "0 0" }, { translate: `${dx * gap}px ${dy * gap}px`, offset: 0.55, easing: "ease-out" }, { translate: "0 0" }],
          { duration: 520 / pace, easing: "cubic-bezier(.5,0,.8,.4)" });
        anim.onfinish = anim.oncancel = () => { from.style.zIndex = ""; };
        await wait(286 / pace);
      }
    }
    if (!alive.current) return;
    const add = events.flatMap((e: GameEvent) => {
      const text = describe(e, st, names);
      return text ? [{ id: nextId.current++, side: st.turn, text: cap(text) }] : [];
    });
    const hits = events.flatMap((e) => (e.e === "hurt" || e.e === "heal") ? [{ id: nextId.current++, at: key(e.at), text: `${e.e === "hurt" ? "−" : "+"}${e.amount}`, good: e.e === "heal" }] : []);
    // Remember where every card was, so ones that change places can slide there.
    before.current = {
      zones: st.players.flatMap((p) => p.slots.map((s) => s.zone)),
      rects: Object.fromEntries(Object.entries(els.current).flatMap(([k, el]) => (el ? [[k, el.getBoundingClientRect()]] : []))),
    };
    setSt(state);
    setLog((l) => [...l, ...add].slice(-60));
    if (hits.length) {
      setPops((p) => [...p, ...hits]);
      setTimeout(() => alive.current && setPops((p) => p.filter((x) => !hits.includes(x))), 1100);
    }
    await wait((a.type === "end" ? 120 : a.type === "attack" ? 420 : 260) / pace);
    if (alive.current) setBusy(false);
  }, [st, names, speed, watch]);

  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    st.players.flatMap((p) => p.slots.map((s) => s.zone)).forEach((zone, i) => {
      const k = `${Math.floor(i / st.rules.cards)}-${i % st.rules.cards}`, el = els.current[k], a = was.rects[k];
      if (zone === was.zones[i] || !el || !a) return;
      const b = el.getBoundingClientRect();
      el.style.zIndex = "4";
      const anim = el.animate(
        [{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: 320 / (watch ? speed : 1), easing: "cubic-bezier(.3,.9,.4,1)" });
      anim.onfinish = anim.oncancel = () => { el.style.zIndex = ""; };
    });
  }, [st, watch, speed]);

  // The computer takes one action at a time, with a pause so you can follow it.
  useEffect(() => {
    if (busy || paused || st.winner !== null || yours) return;
    const id = setTimeout(() => run(choose(st, match.level)), (log.length ? 850 : 1800) / (watch ? speed : 1));
    return () => clearTimeout(id);
  }, [st, busy, paused, yours, match.level, run, speed, watch, log.length]);

  // Left alone, watch mode moves on to another match.
  useEffect(() => {
    if (!watch || st.winner === null || paused) return;
    const id = setTimeout(onAgain, 7000);
    return () => clearTimeout(id);
  }, [watch, st.winner, paused, onAgain]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setSel(null); setPeek(null); } };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  const mine = (type: Action["type"], slot: number) => moves.find((m) => m.type === type && "slot" in m && m.slot === slot);
  const target = (w: Where): Action | undefined => {
    if (sel === null) return undefined;
    if (sel === "deck") return w.side === NEAR && w.slot !== "player" ? mine("refresh", w.slot) : undefined;
    return moves.find((m) => (m.type === "attack" || m.type === "use") && m.slot === sel && sameWhere(m.at, w));
  };
  const deckReady = moves.some((m) => m.type === "refresh");

  function clickCard(side: Side, slot: number) {
    const w: Where = { side, slot }, hit = target(w);
    if (hit) return void run(hit);
    const s = st.players[side].slots[slot];
    if (side === NEAR && yours && !busy) {
      if (!s.card) { const fill = mine("refresh", slot); if (fill) return void run(fill); return; }
      setPeek(null);
      return setSel(sel === slot ? null : slot);
    }
    setSel(null);
    setPeek(s.card && !(peek && sameWhere(peek, w)) ? w : null);
  }
  function clickDeck() {
    if (!deckReady) return;
    const m = typeof sel === "number" ? mine("refresh", sel) : undefined;
    if (m) return void run(m);
    setSel(sel === "deck" ? null : "deck");
  }

  function hint(): { title?: string; text: string } {
    if (st.winner !== null) {
      const rounds = `The match took ${Math.ceil(st.turnCount / 2)} rounds.`;
      return st.winner === "draw" ? { title: "It's a draw", text: rounds } : { title: `${names[st.winner].name} ${names[st.winner].plural ? "win" : "wins"}!`, text: rounds };
    }
    if (peek && peek.slot !== "player") {
      const id = st.players[peek.side].slots[peek.slot].card;
      if (id) return { title: CARD[id].name, text: cardText(id) || CARD[id].flavor };
    }
    // Pointing at any card, in either hand, reads it out.
    if (hover && hover.slot !== "player" && sel === null) {
      const id = st.players[hover.side].slots[hover.slot].card;
      if (id) return { title: CARD[id].name, text: cardText(id) || CARD[id].flavor };
    }
    if (sel === "deck") return { title: "Deck", text: "Choose a card in your hand to swap." };
    if (typeof sel === "number") {
      const s = st.players[NEAR].slots[sel], id = s.card;
      if (id) {
        const d = CARD[id], can = moves.some((m) => (m.type === "attack" || m.type === "use") && m.slot === sel);
        const next = d.kind !== "creature"
          ? can ? "Choose a target." : "Nothing to use it on yet."
          : s.zone === "hand" ? (mine("play", sel) ? "Put it in play, or tap the deck to swap it." : "") : can ? "Choose what to attack." : s.attacked ? "It already attacked this turn." : s.arrived ? "It can attack next turn." : s.stunned ? "It can't attack this turn." : "";
        return { title: d.name, text: [cardText(id), next].filter(Boolean).join(" ") || d.flavor };
      }
    }
    if (yours) {
      if (deckReady && st.players[NEAR].slots.some((s, i) => !s.card && mine("refresh", i))) return { title: "Your turn", text: "Tap a blank card to fill it from the deck." };
      if (moves.length === 1) return { title: "Your turn", text: "Nothing left to do. End your turn." };
      return { title: "Your turn", text: st.players[NEAR].slots.some(inPlay) ? "Choose one of your cards." : "Put a creature in play from your hand." };
    }
    return { title: `${cap(names[st.turn].name)}${watch ? "" : "'s turn"}`, text: log.at(-1)?.text ?? "Thinking it over." };
  }

  const face = (side: Side, i: number): Face => {
    const p = st.players[side], s = p.slots[i];
    if (!s.card) return { card: null, note: s.locked ? "Blank until next turn" : side === NEAR && yours && deckReady ? "Tap to fill" : "Blank" };
    if (!isCreature(s)) return { card: s.card };
    return { card: s.card, attack: attackOf(p, i), defense: defenseLeft(s), maxDefense: maxDefense(s), status: statusOf(st, side, s), extra: s.extra.filter((k) => CARD[s.card!].keyword !== k).map((k) => KEYWORDS[k].name).join(" ") };
  };

  const card = (side: Side, i: number) => {
    const p = st.players[side], s = p.slots[i], w: Where = { side, slot: i }, near = side === NEAR, h = target(w), f = face(side, i);
    const on = (near && sel === i) || (peek !== null && sameWhere(peek, w));
    return (
      <button type="button" ref={(el) => { els.current[key(w)] = el; }} onClick={() => clickCard(side, i)} data-slot={key(w)}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(w); }} onPointerLeave={() => setHover(null)}
        className={`card-btn${on ? " selected" : ""}${h ? (near ? " target friendly" : " target") : ""}`}
        aria-pressed={near ? sel === i : undefined} aria-label={speak(s, f, h !== undefined)}>
        <EinkCard faction={p.faction} face={f} />
        <Pops at={key(w)} pops={pops} />
      </button>
    );
  };

  /** An empty place on the mat. It becomes a button when the selected card can go there. */
  const spot = (side: Side, i: number, to: "play" | "return") => {
    const picked = side === NEAR && sel === i;
    const move = picked ? mine(to, i) ?? (to === "play" ? moves.find((m) => m.type === "use" && m.slot === i && m.at.slot === "player") : undefined) : undefined;
    if (!move) return <span className="spot" />;
    return <button type="button" className="spot open" onClick={() => run(move)}>{move.type === "play" ? "Put in play" : move.type === "use" ? "Use it" : "Pick up"}</button>;
  };

  const row = (side: Side) => {
    const near = side === NEAR, p = st.players[side], me: Where = { side, slot: "player" }, hit = target(me);
    const life = (
      <button type="button" className={`life ${p.faction}${hit ? " target" : ""}`} ref={(el) => { els.current[key(me)] = el; }}
        disabled={!hit} onClick={() => hit && run(hit)} aria-label={`${cap(names[side].name)}: ${p.health} health${hit ? ". Choose as target" : ""}`}>
        <span className="life-name">{cap(names[side].name.replace(/^The /, ""))}</span>
        <span className="life-num">{p.health}</span>
        <span className="pips" aria-hidden="true">{Array.from({ length: st.rules.health }, (_, i) => <i key={i} className={i < p.health ? "full" : ""} />)}</span>
        <Pops at={key(me)} pops={pops} />
      </button>
    );
    return (
      <section className={`row ${near ? "near" : "far"}${st.turn === side && st.winner === null ? " active" : ""}`} aria-label={`${cap(names[side].name)}: cards`}>
        <div className="side">
          {life}
          <div className="piles">
            <span>{p.deck.length}<span className="wide">{p.deck.length === 1 ? " card" : " cards"}</span> left</span>
            <button type="button" onClick={() => setPile(side)} aria-label={`${cap(names[side].owner)} discards: ${count(p.discard.length)}. Look through them`}>
              <PileIcon /><span className="wide">Discards</span><b>{p.discard.length}</b>
            </button>
          </div>
        </div>
        <div className="hand" role="group" aria-label={`${cap(names[side].owner)} hand`}>
          <h2>{near && !watch ? "Your hand" : "Hand"}</h2>
          <div className="places">{p.slots.map((s, i) => <div key={i} className="place">{inPlay(s) ? spot(side, i, "return") : card(side, i)}</div>)}</div>
        </div>
        <div className="board" role="group" aria-label="In play">
          <h2>In play</h2>
          <div className="places">{p.slots.map((s, i) => <div key={i} className="place">{inPlay(s) ? card(side, i) : spot(side, i, "play")}</div>)}</div>
        </div>
      </section>
    );
  };

  const h = hint();
  return (
    <main className={`table${watch ? " watching" : ""}`}>
      {row(other(NEAR))}
      <div className="middle">
        <button type="button" className={`deck${deckReady ? " ready" : ""}${sel === "deck" ? " selected" : ""}`} onClick={clickDeck} disabled={!deckReady} aria-label={deckReady ? "Deck: one tap left this turn" : "Deck"}>
          <span className="deck-screen"><b>Deck</b><span>{st.winner !== null ? "" : st.players[st.turn].taps ? "1 tap left" : "No taps left"}</span></span>
        </button>
        <p className={st.winner !== null ? "hint over" : "hint"} aria-live="polite">{h.title ? <b>{h.title}</b> : null}<span>{h.text}</span></p>
        <div className="controls">
          {st.winner !== null ? <button type="button" className="go" onClick={onAgain}>{watch ? "Next match" : "Play again"}</button>
            : watch ? <>
              <button type="button" className="go" onClick={() => setPaused(!paused)}>{paused ? "Resume" : "Pause"}</button>
              <button type="button" className="quiet" onClick={() => setSpeed(speed === 4 ? 1 : speed * 2)} aria-label={`Speed: ${speed} times`}>{speed}× speed</button>
            </> : <button type="button" className="go" disabled={!yours || busy} onClick={() => run({ type: "end" })}>End turn</button>}
          <button type="button" className="quiet" onClick={onExit}>{st.winner !== null ? "Change decks" : "Leave game"}</button>
        </div>
      </div>
      {row(NEAR)}
      {pile !== null ? <Discards player={st.players[pile]} owner={cap(names[pile].owner)} onClose={() => setPile(null)} /> : null}
      <aside className="log" aria-label="What happened">
        <h2>What happened</h2>
        <ol>{log.slice(-16).map((l) => <li key={l.id} className={st.players[l.side].faction}>{l.text}</li>)}</ol>
      </aside>
    </main>
  );
}

function statusOf(st: State, side: Side, s: Slot): string {
  if (s.zone === "hand") return "";
  if (s.stunned) return "Stunned";
  if (st.turn !== side) return "";
  if (s.attacked) return "Done";
  if (s.arrived && !has(s, "pounce")) return "Resting";
  return "Ready";
}
function speak(s: Slot, f: Face, target: boolean) {
  if (!s.card) return f.note ?? "Blank card";
  const d = CARD[s.card];
  const stats = d.kind === "creature" ? `, attack ${f.attack}, defense ${f.defense}, ${s.zone === "table" ? "in play" : "in hand"}` : `, ${d.kind}`;
  return `${d.name}${stats}. ${cardText(s.card)}${f.status ? ` ${f.status}.` : ""}${target ? " Choose as target." : ""}`;
}
const Pops = ({ at, pops }: { at: string; pops: { id: number; at: string; text: string; good: boolean }[] }) =>
  <>{pops.filter((p) => p.at === at).map((p) => <span key={p.id} className={`pop${p.good ? " good" : ""}`} aria-hidden="true">{p.text}</span>)}</>;
