/**
 * The rules of Cats, Dogs & Frogs. Pure functions: no React, no timers, no
 * Math.random (the shuffle uses the seed kept in the state).
 *
 * Each player owns three physical cards. A card is in the hand, on the table,
 * or blank, and it keeps its lane wherever it is.
 */
import { CARD, deckList, type CardDef, type Faction, type Keyword } from "./cards";

/** The knobs. Tests and scripts/balance.ts can pass their own. */
export const RULES = {
  health: 15,
  cards: 3,
  /** How many creatures you can put in play each turn. 3 means no limit. */
  deploys: 3,
  /** Creatures wait a turn before attacking (Pounce skips this). */
  arriveTired: true,
  /** A creature that is attacked hits back. */
  hitBack: true,
  /** The first player has no deck tap on turn one, to offset going first. */
  firstPlayerDraws: false,
  /** The game is a draw after this many turns (both players counted). */
  maxTurns: 120,
};
export type Rules = typeof RULES;

export type Side = 0 | 1;
export interface Slot {
  /** Card id, or null when the screen is blank. */
  card: string | null;
  zone: "hand" | "table";
  damage: number;
  plusAttack: number;
  plusDefense: number;
  extra: Keyword[];
  /** Has attacked this turn. */
  attacked: boolean;
  /** Came down this turn. */
  arrived: boolean;
  /** Turns left of Big Bark. */
  stunned: boolean;
  usedLife: boolean;
  /** Went blank this turn, so the deck can't fill it until the owner's next turn. */
  locked: boolean;
}
export interface Player {
  faction: Faction;
  health: number;
  slots: Slot[];
  deck: string[];
  discard: string[];
  /** Deck taps left this turn. */
  taps: number;
  /** Creatures put in play this turn. */
  deployed: number;
}
export interface State {
  rules: Rules;
  players: [Player, Player];
  turn: Side;
  turnCount: number;
  winner: Side | "draw" | null;
  seed: number;
}

export type Where = { side: Side; slot: number } | { side: Side; slot: "player" };
export type Action =
  | { type: "play"; slot: number }
  | { type: "use"; slot: number; at: Where }
  | { type: "attack"; slot: number; at: Where }
  | { type: "return"; slot: number }
  | { type: "refresh"; slot: number }
  | { type: "end" };

/** What happened, in order, for the log and the animations. */
export type GameEvent =
  | { e: "refresh"; side: Side; slot: number; from: string | null; to: string }
  | { e: "shuffle"; side: Side }
  | { e: "play"; side: Side; slot: number; card: string }
  | { e: "return"; side: Side; slot: number; card: string; forced: boolean }
  | { e: "use"; side: Side; slot: number; card: string; at: Where }
  | { e: "attack"; side: Side; slot: number; card: string; at: Where }
  | { e: "hurt"; at: Where; amount: number }
  | { e: "heal"; at: Where; amount: number }
  | { e: "saved"; at: Where; card: string }
  | { e: "down"; at: Where; card: string }
  | { e: "turn"; side: Side }
  | { e: "over"; winner: Side | "draw" };

const emptySlot = (card: string | null = null, locked = false): Slot => ({
  card, zone: "hand", damage: 0, plusAttack: 0, plusDefense: 0, extra: [],
  attacked: false, arrived: false, stunned: false, usedLife: false, locked,
});

export const other = (s: Side): Side => (s === 0 ? 1 : 0);
export const def = (s: Slot): CardDef | null => (s.card ? CARD[s.card] : null);
export const isCreature = (s: Slot) => def(s)?.kind === "creature";
export const inPlay = (s: Slot) => s.card !== null && s.zone === "table";
export const has = (s: Slot, k: Keyword) => def(s)?.keyword === k || s.extra.includes(k);

export function attackOf(p: Player, i: number): number {
  const s = p.slots[i], d = def(s);
  if (!d) return 0;
  const pack = has(s, "pack") && p.slots.some((o, j) => j !== i && inPlay(o));
  return d.attack + s.plusAttack + (pack ? 1 : 0);
}
export const maxDefense = (s: Slot) => (def(s)?.defense ?? 0) + s.plusDefense;
export const defenseLeft = (s: Slot) => maxDefense(s) - s.damage;

/** mulberry32, with the seed carried in the state. */
function random(st: { seed: number }): number {
  st.seed = (st.seed + 0x6d2b79f5) | 0;
  let t = st.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(st: { seed: number }, a: string[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(st) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newGame(a: Faction, b: Faction, seed: number, first: Side = 0, rules: Rules = RULES): State {
  const rng = { seed: seed | 0 };
  const make = (faction: Faction): Player => {
    const deck = shuffle(rng, deckList(faction));
    // Everyone opens with at least one creature, so nobody loses to the shuffle.
    if (!deck.slice(0, rules.cards).some((id) => CARD[id].kind === "creature")) {
      const k = deck.findIndex((id) => CARD[id].kind === "creature");
      [deck[0], deck[k]] = [deck[k], deck[0]];
    }
    const slots = deck.splice(0, rules.cards).map((id) => emptySlot(id));
    return { faction, health: rules.health, slots, deck, discard: [], taps: 0, deployed: 0 };
  };
  const st: State = { rules, players: [make(a), make(b)], turn: first, turnCount: 1, winner: null, seed: 0 };
  st.players[first].taps = rules.firstPlayerDraws ? 1 : 0;
  st.seed = rng.seed;
  return st;
}

export const canAttack = (st: State, side: Side, i: number) => {
  const s = st.players[side].slots[i];
  return inPlay(s) && isCreature(s) && !s.attacked && !s.stunned && attackOf(st.players[side], i) > 0 &&
    (!s.arrived || !st.rules.arriveTired || has(s, "pounce"));
};

export function attackTargets(st: State, i: number): Where[] {
  if (!canAttack(st, st.turn, i)) return [];
  const foe = other(st.turn), them = st.players[foe], me = st.players[st.turn].slots[i];
  const up = them.slots.flatMap((s, slot) => (inPlay(s) ? [slot] : []));
  const guards = up.filter((slot) => has(them.slots[slot], "guard"));
  const out: Where[] = (guards.length ? guards : up).map((slot) => ({ side: foe, slot }));
  if (!up.length || has(me, "sneak")) out.push({ side: foe, slot: "player" });
  return out;
}

export function useTargets(st: State, i: number): Where[] {
  const side = st.turn, me = st.players[side], s = me.slots[i], d = def(s);
  if (!d || d.kind === "creature" || s.zone !== "hand") return [];
  const foe = other(side);
  switch (d.target) {
    case "enemy-creature": return st.players[foe].slots.flatMap((o, slot) => (inPlay(o) ? [{ side: foe, slot }] : []));
    case "own-creature": return me.slots.flatMap((o, slot) => (inPlay(o) ? [{ side, slot }] : []));
    case "own-blank": return me.slots.flatMap((o, slot) => (o.card === null ? [{ side, slot }] : []));
    default: return [{ side: foe, slot: "player" }];
  }
}

export const canPlay = (st: State, i: number) => {
  const s = st.players[st.turn].slots[i];
  return isCreature(s) && s.zone === "hand" && st.players[st.turn].deployed < st.rules.deploys;
};
export const canReturn = (st: State, i: number) => {
  const s = st.players[st.turn].slots[i];
  return inPlay(s) && s.damage === 0;
};
export const canRefresh = (st: State, i: number) => {
  const p = st.players[st.turn], s = p.slots[i];
  return p.taps > 0 && s.zone === "hand" && !s.locked;
};

export function legalActions(st: State): Action[] {
  if (st.winner !== null) return [];
  const out: Action[] = [];
  st.players[st.turn].slots.forEach((_, slot) => {
    if (canPlay(st, slot)) out.push({ type: "play", slot });
    for (const at of useTargets(st, slot)) out.push({ type: "use", slot, at });
    for (const at of attackTargets(st, slot)) out.push({ type: "attack", slot, at });
    if (canReturn(st, slot)) out.push({ type: "return", slot });
    if (canRefresh(st, slot)) out.push({ type: "refresh", slot });
  });
  out.push({ type: "end" });
  return out;
}

export const sameWhere = (a: Where, b: Where) => a.side === b.side && a.slot === b.slot;
const sameAction = (a: Action, b: Action) =>
  a.type === b.type &&
  ("slot" in a ? a.slot === (b as { slot: number }).slot : true) &&
  ("at" in a ? sameWhere(a.at, (b as { at: Where }).at) : true);

export const clone = (st: State): State => ({
  ...st,
  players: st.players.map((p) => ({
    ...p, deck: p.deck.slice(), discard: p.discard.slice(),
    slots: p.slots.map((s) => ({ ...s, extra: s.extra.slice() })),
  })) as [Player, Player],
});

/** Apply one legal action. Returns a new state; the old one is untouched. */
export function apply(prev: State, a: Action): { state: State; events: GameEvent[] } {
  if (!legalActions(prev).some((x) => sameAction(x, a))) throw new Error(`Not a legal move: ${JSON.stringify(a)}`);
  const st = clone(prev), ev: GameEvent[] = [];
  const side = st.turn, foe = other(side), me = st.players[side];

  const blank = (who: Side, i: number) => {
    const p = st.players[who], s = p.slots[i];
    if (s.card) p.discard.push(s.card);
    // Only the player whose turn it is could still tap the deck, so only they need the lock.
    p.slots[i] = emptySlot(null, who === side);
  };
  const draw = (who: Side, i: number) => {
    const p = st.players[who], from = p.slots[i].card;
    if (!p.deck.length && p.discard.length) {
      p.deck = shuffle(st, p.discard); p.discard = [];
      ev.push({ e: "shuffle", side: who });
    }
    const to = p.deck.shift();
    if (!to) return;
    if (from) p.discard.push(from);
    p.slots[i] = emptySlot(to);
    ev.push({ e: "refresh", side: who, slot: i, from, to });
  };
  const heal = (who: Side, n: number) => {
    const p = st.players[who], got = Math.min(n, st.rules.health - p.health);
    if (got > 0) { p.health += got; ev.push({ e: "heal", at: { side: who, slot: "player" }, amount: got }); }
  };
  const hurt = (at: Where, n: number, toxic = false) => {
    if (n <= 0) return;
    ev.push({ e: "hurt", at, amount: n });
    if (at.slot === "player") {
      const p = st.players[at.side];
      p.health = Math.max(0, p.health - n);
      return;
    }
    const s = st.players[at.side].slots[at.slot];
    s.damage += toxic ? Math.max(n, defenseLeft(s)) : n;
    if (defenseLeft(s) > 0) return;
    if (has(s, "ninelives") && !s.usedLife) {
      s.usedLife = true;
      s.damage = maxDefense(s) - 1;
      ev.push({ e: "saved", at, card: s.card! });
    }
  };
  const sweep = () => {
    for (const who of [0, 1] as Side[]) st.players[who].slots.forEach((s, slot) => {
      if (inPlay(s) && defenseLeft(s) <= 0) { ev.push({ e: "down", at: { side: who, slot }, card: s.card! }); blank(who, slot); }
    });
  };

  switch (a.type) {
    case "play": {
      const s = me.slots[a.slot];
      s.zone = "table"; s.arrived = true; me.deployed++;
      ev.push({ e: "play", side, slot: a.slot, card: s.card! });
      break;
    }
    case "return": {
      const s = me.slots[a.slot];
      ev.push({ e: "return", side, slot: a.slot, card: s.card!, forced: false });
      // Buffs wipe off, but a creature that already attacked stays tired this turn.
      me.slots[a.slot] = { ...emptySlot(s.card), attacked: s.attacked, stunned: s.stunned, usedLife: s.usedLife };
      break;
    }
    case "refresh": me.taps--; draw(side, a.slot); break;
    case "attack": {
      const s = me.slots[a.slot], power = attackOf(me, a.slot);
      s.attacked = true;
      ev.push({ e: "attack", side, slot: a.slot, card: s.card!, at: a.at });
      if (a.at.slot === "player") hurt(a.at, power);
      else {
        const them = st.players[foe], t = them.slots[a.at.slot], back = attackOf(them, a.at.slot);
        const backToxic = has(t, "toxic");
        hurt(a.at, power, has(s, "toxic"));
        if (st.rules.hitBack && !has(s, "tongue")) hurt({ side, slot: a.slot }, back, backToxic);
        sweep();
      }
      break;
    }
    case "use": {
      const id = me.slots[a.slot].card!, fx = CARD[id].effect!;
      ev.push({ e: "use", side, slot: a.slot, card: id, at: a.at });
      blank(side, a.slot);
      const p = st.players[a.at.side];
      const t = a.at.slot === "player" ? null : p.slots[a.at.slot];
      if (fx.do === "damage") hurt(a.at, fx.amount);
      else if (fx.do === "damageAll") {
        p.slots.forEach((s, slot) => inPlay(s) && hurt({ side: a.at.side, slot }, fx.amount));
        heal(side, fx.heal);
      } else if (fx.do === "bounce" && t) {
        ev.push({ e: "return", side: a.at.side, slot: a.at.slot as number, card: t.card!, forced: true });
        p.slots[a.at.slot as number] = emptySlot(t.card);
      } else if (fx.do === "stun" && t) { t.stunned = true; hurt(a.at, fx.amount); }
      else if (fx.do === "redraw") { draw(side, a.at.slot as number); heal(side, fx.heal); }
      else if (fx.do === "buff" && t) {
        t.plusAttack += fx.attack; t.plusDefense += fx.defense;
        if (fx.mend) t.damage = 0;
        if (fx.gives && !has(t, fx.gives)) t.extra.push(fx.gives);
      }
      sweep();
      break;
    }
    case "end": {
      for (const s of me.slots) { s.attacked = false; s.arrived = false; s.stunned = false; s.locked = false; }
      st.turn = foe; st.turnCount++;
      const p = st.players[foe];
      p.taps = 1; p.deployed = 0;
      ev.push({ e: "turn", side: foe });
      p.slots.forEach((s) => {
        if (!inPlay(s)) return;
        if (has(s, "grow")) { s.plusAttack++; s.plusDefense++; }
        if (has(s, "song")) heal(foe, 1);
      });
    }
  }
  if (st.players[foe].health <= 0) st.winner = side;
  else if (st.players[side].health <= 0) st.winner = foe;
  else if (st.turnCount > st.rules.maxTurns) st.winner = "draw";
  if (st.winner !== null) ev.push({ e: "over", winner: st.winner });
  return { state: st, events: ev };
}
