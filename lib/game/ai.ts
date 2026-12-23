/**
 * The computer player. Hands are open in this game, so it may look at both
 * players' cards, but never at the order of either deck: a deck tap is planned
 * as "some average card" and it thinks again once the real card is showing.
 */
import { apply, attackOf, canAttack, clone, def, defenseLeft, has, inPlay, legalActions, other, type Action, type Side, type State } from "./engine";

export type Level = "easy" | "normal" | "hard";

function slotValue(st: State, side: Side, i: number): number {
  const p = st.players[side], s = p.slots[i], d = def(s);
  if (!d) return s.locked ? -0.4 : 0;
  if (d.kind !== "creature") return 2.6;
  const atk = attackOf(p, i), left = defenseLeft(s);
  let v = 1 + atk * 1.05 + left * 0.75;
  if (has(s, "toxic")) v += 2.4;
  if (has(s, "sneak")) v += 1.6;
  if (has(s, "tongue")) v += 1;
  if (has(s, "guard")) v += 0.7;
  if (has(s, "ninelives") && !s.usedLife) v += 1.5;
  if (has(s, "grow")) v += 1.5;
  if (has(s, "song")) v += 1;
  if (s.stunned && side !== st.turn) v -= atk * 0.8;
  // A creature in the hand is safe, but it isn't blocking or threatening anyone.
  return s.zone === "hand" ? Math.min(v * 0.62, 4) : v;
}

export function evaluate(st: State, me: Side): number {
  if (st.winner !== null) return st.winner === "draw" ? 0 : st.winner === me ? 1000 : -1000;
  const score = (side: Side) => {
    const p = st.players[side];
    let v = p.health * 0.9 - (p.health < 6 ? (6 - p.health) * 0.8 : 0);
    p.slots.forEach((_, i) => { v += slotValue(st, side, i); });
    if (!p.slots.some(inPlay)) v -= 2.5;
    return v;
  };
  return score(me) - score(other(me));
}

/** Try an action without peeking: a deck tap leaves an unknown card worth a bit. */
function imagine(st: State, a: Action): { state: State; bonus: number } {
  const redraw = a.type === "refresh" || (a.type === "use" && a.at.slot !== "player" && a.at.side === st.turn && st.players[st.turn].slots[a.at.slot].card === null);
  if (!redraw) return { state: apply(st, a).state, bonus: 0 };
  const s = clone(st), p = s.players[s.turn];
  const target = a.type === "refresh" ? a.slot : ((a as { at: { slot: number } }).at.slot);
  if (a.type === "refresh") p.taps--; else p.slots[a.slot] = { ...p.slots[target], locked: true };
  p.slots[target] = { ...p.slots[target], card: null, locked: true };
  return { state: s, bonus: 3.3 };
}

/** Total damage the side to move could do to the player right now. */
function threat(st: State, side: Side): number {
  const p = st.players[side], foe = st.players[other(side)];
  const open = !foe.slots.some(inPlay);
  return p.slots.reduce((n, s, i) => n + (canAttack(st, side, i) && (open || has(s, "sneak")) ? attackOf(p, i) : 0), 0);
}

interface Line { state: State; bonus: number; first: Action | null; done: boolean; score: number }

/** Beam search over whole turns; returns finished turns, best first. */
function turns(st: State, width: number, me: Side): Line[] {
  let live: Line[] = [{ state: st, bonus: 0, first: null, done: false, score: 0 }];
  const done: Line[] = [], seen = new Set<string>();
  for (let depth = 0; depth < 10 && live.length; depth++) {
    const next: Line[] = [];
    for (const l of live) for (const a of legalActions(l.state)) {
      const { state, bonus } = imagine(l.state, a);
      const total = l.bonus + bonus, first = l.first ?? a;
      const line: Line = { state, bonus: total, first, done: a.type === "end" || state.winner !== null, score: 0 };
      // A win is a win, and the sooner the better.
      line.score = state.winner === me ? 1000 - depth : evaluate(state, me) + total;
      if (line.done) {
        if (state.winner === null && threat(state, state.turn) >= state.players[me].health) line.score -= 400;
        done.push(line);
        continue;
      }
      const key = JSON.stringify([state.players[0].slots, state.players[1].slots, state.players[0].health, state.players[1].health, state.players[me].taps]);
      if (!seen.has(key)) { seen.add(key); next.push(line); }
    }
    live = next.sort((a, b) => b.score - a.score).slice(0, width);
  }
  return done.sort((a, b) => b.score - a.score);
}

/** Pick the next single action. Call again after applying it. */
export function choose(st: State, level: Level, rand: () => number = Math.random): Action {
  const me = st.turn;
  if (level === "easy") {
    // Plays quickly and a bit carelessly: looks one move ahead, with wobble.
    const scored = legalActions(st).map((a) => {
      const { state, bonus } = imagine(st, a);
      let score = evaluate(state, me) + bonus + rand() * 3;
      if (a.type === "return") score -= 4;
      if (a.type === "end") score -= 0.5;
      return { a, score };
    });
    return scored.sort((x, y) => y.score - x.score)[0].a;
  }
  const lines = turns(st, level === "hard" ? 14 : 6, me);
  if (level === "normal") return lines[0].first!;
  // Hard: check the best few turns against the other player's best answer.
  let best = lines[0], bestScore = -Infinity;
  for (const l of lines.slice(0, 8)) {
    let score = l.score;
    if (l.state.winner === null) {
      const reply = turns(l.state, 4, other(me))[0];
      score = evaluate(reply.state, me) - reply.bonus + l.bonus + l.score * 0.15;
    }
    if (score > bestScore) { bestScore = score; best = l; }
  }
  return best.first!;
}
