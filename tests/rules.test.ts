import { describe, expect, it } from "vitest";
import { CARDS, deckList, FACTION_IDS } from "@/lib/game/cards";
import { apply, attackTargets, canReturn, legalActions, newGame, useTargets, type Action, type Side, type Slot, type State } from "@/lib/game/engine";
import { choose, type Level } from "@/lib/game/ai";

const slot = (card: string | null, zone: "hand" | "table" = "hand", more: Partial<Slot> = {}): Slot => ({
  card, zone, damage: 0, plusAttack: 0, plusDefense: 0, extra: [], attacked: false, arrived: false, stunned: false, usedLife: false, locked: false, ...more,
});
/** A game with these exact cards on the table, near side to move. */
function set(near: Slot[], far: Slot[]): State {
  const st = newGame("cats", "dogs", 1);
  st.players[0].slots = near; st.players[1].slots = far; st.players[0].taps = 1;
  return st;
}
const go = (st: State, ...as: Action[]) => as.reduce((s, a) => apply(s, a).state, st);
const at = (side: Side, s: number | "player") => ({ side, slot: s }) as never;
const end: Action = { type: "end" };

describe("setup", () => {
  it("deals 3 cards and 15 health each, from separate decks", () => {
    const st = newGame("cats", "frogs", 7);
    for (const p of st.players) {
      expect(p.slots).toHaveLength(3);
      expect(p.health).toBe(15);
      expect([...p.slots.map((s) => s.card!), ...p.deck].sort()).toEqual(deckList(p.faction).sort());
    }
  });
  it("has 10 different cards per faction with unique ids", () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(30);
    for (const f of FACTION_IDS) expect(deckList(f)).toHaveLength(20);
  });
});

describe("the hand", () => {
  it("starts with every card in the hand and nothing in play", () => {
    for (let n = 0; n < 50; n++) for (const p of newGame("cats", "dogs", n).players) expect(p.slots.every((s) => s.zone === "hand")).toBe(true);
  });
  it("can limit how many creatures go down each turn", () => {
    const st = set([slot("boxed-loaf"), slot("boxed-loaf"), slot(null)], [slot(null), slot(null), slot(null)]);
    st.rules = { ...st.rules, deploys: 1 };
    const one = go(st, { type: "play", slot: 0 });
    expect(legalActions(one).some((a) => a.type === "play")).toBe(false);
    expect(legalActions(go(one, end, end))).toContainEqual({ type: "play", slot: 1 });
  });
});

describe("the deck", () => {
  it("can be tapped once per turn, and only for cards in the hand", () => {
    const st = set([slot("boxed-loaf"), slot("boxed-loaf"), slot("boxed-loaf", "table")], [slot(null), slot(null), slot(null)]);
    expect(legalActions(st).filter((a) => a.type === "refresh")).toHaveLength(2);
    expect(legalActions(go(st, { type: "refresh", slot: 0 })).some((a) => a.type === "refresh")).toBe(false);
  });
  it("reshuffles the discards when it runs out", () => {
    const st = set([slot("boxed-loaf"), slot(null), slot(null)], [slot(null), slot(null), slot(null)]);
    st.players[0].deck = []; st.players[0].discard = ["catnip"];
    const { state, events } = apply(st, { type: "refresh", slot: 0 });
    expect(state.players[0].slots[0].card).toBe("catnip");
    expect(state.players[0].discard).toEqual(["boxed-loaf"]);
    expect(events[0]).toEqual({ e: "shuffle", side: 0 });
  });
});

describe("attacking", () => {
  const foe = [slot("couch-bear", "table"), slot("porch-barker"), slot(null)];
  it("is blocked from the player while a creature is in play", () => {
    expect(attackTargets(set([slot("boxed-loaf", "table"), slot(null), slot(null)], foe), 0)).toEqual([at(1, 0)]);
    expect(attackTargets(set([slot("boxed-loaf", "table"), slot(null), slot(null)], [slot("couch-bear"), slot(null), slot(null)]), 0)).toEqual([at(1, "player")]);
  });
  it("lets every creature attack once a turn", () => {
    let st = set([slot("boxed-loaf", "table"), slot("window-watcher", "table"), slot(null)], [slot("couch-bear"), slot(null), slot(null)]);
    st = go(st, { type: "attack", slot: 0, at: at(1, "player") }, { type: "attack", slot: 1, at: at(1, "player") });
    expect(st.players[1].health).toBe(12);
    expect(legalActions(st).some((a) => a.type === "attack")).toBe(false);
  });
  it("hits back, keeps damage, and blanks a creature that runs out", () => {
    const st = go(set([slot("hallway-racer", "table"), slot(null), slot(null)], foe), { type: "attack", slot: 0, at: at(1, 0) });
    expect(st.players[1].slots[0].damage).toBe(4);
    expect(st.players[0].slots[0].card).toBeNull();
  });
  it("makes new creatures wait a turn, except Pounce", () => {
    const st = go(set([slot("boxed-loaf"), slot("alley-scrapper"), slot(null)], [slot(null), slot(null), slot(null)]), { type: "play", slot: 0 }, { type: "play", slot: 1 });
    expect(attackTargets(st, 0)).toEqual([]);
    expect(attackTargets(st, 1)).toEqual([at(1, "player")]);
    expect(attackTargets(go(st, end, end), 0)).toHaveLength(1);
  });
  it("ends the game at zero", () => {
    const st = set([slot("hallway-racer", "table"), slot(null), slot(null)], [slot(null), slot(null), slot(null)]);
    st.players[1].health = 4;
    expect(go(st, { type: "attack", slot: 0, at: at(1, "player") }).winner).toBe(0);
  });
});

describe("picking up", () => {
  it("only works on undamaged creatures, and never gives a second attack", () => {
    const st = set([slot("alley-scrapper", "table"), slot("boxed-loaf", "table", { damage: 1 }), slot(null)], [slot(null), slot(null), slot(null)]);
    expect(canReturn(st, 0)).toBe(true);
    expect(canReturn(st, 1)).toBe(false);
    const again = go(st, { type: "attack", slot: 0, at: at(1, "player") }, { type: "return", slot: 0 }, { type: "play", slot: 0 });
    expect(attackTargets(again, 0)).toEqual([]);
  });
});

describe("abilities and buffs", () => {
  it("go blank until your next turn", () => {
    let st = go(set([slot("catnip"), slot("boxed-loaf", "table"), slot(null, "hand", { locked: true })], [slot(null), slot(null), slot(null)]), { type: "use", slot: 0, at: at(0, 1) });
    expect(st.players[0].slots[1].plusAttack).toBe(2);
    expect(st.players[0].slots[0].card).toBeNull();
    expect(legalActions(st).some((a) => a.type === "refresh")).toBe(false);
    st = go(st, end, end);
    expect(legalActions(st)).toContainEqual({ type: "refresh", slot: 0 });
  });
  it("Fetch fills a blank right away", () => {
    const st = set([slot("fetch"), slot(null, "hand", { locked: true }), slot(null)], [slot(null), slot(null), slot(null)]);
    expect(go(st, { type: "use", slot: 0, at: at(0, 1) }).players[0].slots[1].card).not.toBeNull();
  });
  it("Big Bark stops the next attack, then wears off", () => {
    let st = go(set([slot("big-bark"), slot("boxed-loaf", "table"), slot(null)], [slot("couch-bear", "table"), slot(null), slot(null)]), { type: "use", slot: 0, at: at(1, 0) }, end);
    expect(attackTargets(st, 0)).toEqual([]);
    st = go(st, end, end);
    expect(attackTargets(st, 0)).toHaveLength(1);
  });
  it("can only target creatures in play", () => {
    expect(useTargets(set([slot("hairball"), slot(null), slot(null)], [slot("couch-bear"), slot("good-boy", "table"), slot(null)]), 0)).toEqual([at(1, 1)]);
  });
});

describe("creature powers", () => {
  const one = (id: string, more?: Partial<Slot>) => [slot(id, "table", more), slot(null), slot(null)];
  it("Guard, Sneak, Long tongue, Toxic and Nine lives", () => {
    const guarded = [slot("good-boy", "table"), slot("couch-bear", "table"), slot(null)];
    expect(attackTargets(set(one("boxed-loaf"), guarded), 0)).toEqual([at(1, 0)]);
    expect(attackTargets(set(one("midnight-prowler"), guarded), 0)).toEqual([at(1, 0), at(1, "player")]);
    expect(go(set(one("lily-lurker"), one("couch-bear")), { type: "attack", slot: 0, at: at(1, 0) }).players[0].slots[0].damage).toBe(0);
    expect(go(set(one("dart-frog"), one("couch-bear")), { type: "attack", slot: 0, at: at(1, 0) }).players[1].slots[0].card).toBeNull();
    const old = go(set(one("junkyard-duchess"), one("old-marmalade")), { type: "attack", slot: 0, at: at(1, 0) }).players[1].slots[0];
    expect([old.card, old.damage, old.usedLife]).toEqual(["old-marmalade", 2, true]);
  });
  it("Grows and Rain song work at the start of your turn", () => {
    const st = set([slot("tadpole-trio", "table"), slot("rain-singer", "table"), slot(null)], [slot(null), slot(null), slot(null)]);
    st.players[0].health = 10;
    const next = go(st, end, end).players[0];
    expect([next.slots[0].plusAttack, next.slots[0].plusDefense, next.health]).toEqual([1, 1, 11]);
  });
});

describe("the computer player", () => {
  it("finishes every match with legal moves, keeping 20 cards per side", () => {
    let n = 0;
    for (const level of ["easy", "normal", "hard"] as Level[]) for (const a of FACTION_IDS) for (const b of FACTION_IDS) {
      let st = newGame(a, b, ++n, (n & 1) as Side);
      while (st.winner === null) st = apply(st, choose(st, level)).state;
      for (const p of st.players) expect(p.deck.length + p.discard.length + p.slots.filter((s) => s.card).length).toBe(20);
    }
  });
  it("takes a win when it has one, and never depends on the deck order", () => {
    const st = set([slot("hallway-racer", "table"), slot("boxed-loaf"), slot("catnip")], [slot(null), slot("couch-bear"), slot(null)]);
    st.players[1].health = 4;
    expect(choose(st, "normal")).toEqual({ type: "attack", slot: 0, at: at(1, "player") });
    const a = newGame("cats", "dogs", 3), b = structuredClone(a);
    b.players[0].deck.reverse(); b.players[1].deck.reverse(); a.players[0].taps = b.players[0].taps = 1;
    expect(choose(a, "hard")).toEqual(choose(b, "hard"));
  });
});
