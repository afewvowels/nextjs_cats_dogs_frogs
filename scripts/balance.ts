/**
 * Have the computer play itself and print win rates.
 *   npm run balance            200 games per pairing, normal level
 *   npm run balance -- 1000 hard
 */
import { FACTION_IDS, CARDS } from "../lib/game/cards";
import { apply, newGame, RULES, type Side } from "../lib/game/engine";
import { choose, type Level } from "../lib/game/ai";

const games = Number(process.argv[2] ?? 200), level = (process.argv[3] ?? "normal") as Level;
const rules = { ...RULES, ...JSON.parse(process.argv[4] ?? "{}") };
let firstWins = 0, total = 0, turns = 0, draws = 0;
const lengths: number[] = [];
const played: Record<string, [number, number]> = {};
for (const a of FACTION_IDS) for (const b of FACTION_IDS) {
  if (a > b) continue;
  let wins = 0, decided = 0;
  for (let g = 0; g < games; g++) {
    const first = (g % 2) as Side;
    let st = newGame(a, b, g * 7919 + 13, first, rules);
    const used: [Set<string>, Set<string>] = [new Set(), new Set()];
    while (st.winner === null) {
      const act = choose(st, level);
      if (act.type === "play" || act.type === "use") used[st.turn].add(st.players[st.turn].slots[act.slot].card!);
      st = apply(st, act).state;
    }
    total++; turns += st.turnCount; lengths.push(st.turnCount);
    if (st.winner === "draw") { draws++; continue; }
    decided++;
    if (st.winner === 0) wins++;
    if (st.winner === first) firstWins++;
    for (const s of [0, 1] as Side[]) for (const id of used[s]) {
      const r = (played[id] ??= [0, 0]); r[1]++; if (st.winner === s) r[0]++;
    }
  }
  console.log(`${a} vs ${b}: ${a} win ${((wins / decided) * 100).toFixed(0)}% of ${decided}`);
}
lengths.sort((x, y) => x - y);
console.log(`first player wins ${((firstWins / (total - draws)) * 100).toFixed(0)}%, median ${lengths[total >> 1]} turns, 90% under ${lengths[Math.floor(total * 0.9)]}, draws ${draws}/${total}`);
console.log(CARDS.map((c) => { const r = played[c.id] ?? [0, 1]; return `${c.id} ${((r[0] / r[1]) * 100).toFixed(0)}`; }).join("  "));
