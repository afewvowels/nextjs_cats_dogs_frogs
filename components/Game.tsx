"use client";
import { useCallback, useState } from "react";
import { FACTIONS, FACTION_IDS, type Faction } from "@/lib/game/cards";
import type { Level } from "@/lib/game/ai";
import CardArt from "./CardArt";
import Footer from "./Footer";
import Table, { type Match } from "./Table";

const LEAD: Record<Faction, string> = { cats: "alley-scrapper", dogs: "good-boy", frogs: "bullfrog-baron" };
const LEVELS: [Level, string][] = [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]];
const seed = () => Math.floor(Math.random() * 2 ** 31);
/** A random faction, never the one it will face, so the two sides stay easy to tell apart. */
const any = (not?: Faction) => { const f = FACTION_IDS.filter((x) => x !== not); return f[Math.floor(Math.random() * f.length)]; };

export default function Game() {
  const [mode, setMode] = useState<Match["mode"]>("play");
  const [near, setNear] = useState<Faction>("cats");
  const [far, setFar] = useState<Faction | "any">("any");
  const [level, setLevel] = useState<Level>("normal");
  const [match, setMatch] = useState<Match | null>(null);

  const start = () => setMatch({ mode, near, far: far === "any" ? any(near) : far, level: mode === "watch" ? "hard" : level, seed: seed() });
  const again = useCallback(() => setMatch((m) => {
    if (!m) return m;
    if (m.mode === "watch") { const n = any(); return { ...m, near: n, far: any(n), seed: seed() }; }
    return { ...m, far: far === "any" ? any(m.near) : far, seed: seed() };
  }), [far]);

  if (match) return <Table key={match.seed} match={match} onExit={() => setMatch(null)} onAgain={again} />;
  return (
    <>
    <main className="setup">
      <div className="intro">
        <h1>Cats, Dogs <span>&amp;</span> Frogs</h1>
        <p>A quick card game for three <span className="nowrap">e-ink</span> cards each. Tap them together to attack, tap the deck to draw, and take the other side from 15 to zero.</p>
        <Pick label="What do you want to do?" name="mode" value={mode} set={setMode} options={[["play", "Play a match"], ["watch", "Watch a match"]]} />
      </div>
      <fieldset className="decks">
        <legend>{mode === "play" ? "Pick your deck" : "Pick the near deck"}</legend>
        {FACTION_IDS.map((f) => (
          <label key={f} className="deck-pick">
            <input type="radio" name="near" value={f} checked={near === f} onChange={() => setNear(f)} />
            <span className={`shell ${f}`}><span className="screen"><span className="card-name">{FACTIONS[f].name}</span><CardArt id={LEAD[f]} className="card-art" /><span className="card-text">{FACTIONS[f].style}</span></span></span>
          </label>
        ))}
      </fieldset>
      <div className="start">
        <Pick label={mode === "play" ? "Play against" : "The far deck"} name="far" value={far} set={setFar} options={[["any", "Surprise me"], ...FACTION_IDS.map((f) => [f, FACTIONS[f].name] as [Faction, string])]} />
        {mode === "play" ? <Pick label="How tough?" name="level" value={level} set={setLevel} options={LEVELS} /> : null}
        <button type="button" className="go big" onClick={start}>{mode === "play" ? "Deal me in" : "Start watching"}</button>
      </div>
    </main>
    <Footer />
    </>
  );
}

function Pick<T extends string>({ label, name, value, set, options }: { label: string; name: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <fieldset className="pick">
      <legend>{label}</legend>
      <div>{options.map(([v, text]) => <label key={v}><input type="radio" name={name} value={v} checked={value === v} onChange={() => set(v)} /><span>{text}</span></label>)}</div>
    </fieldset>
  );
}
