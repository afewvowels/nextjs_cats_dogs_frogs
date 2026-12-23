import { CARD } from "./game/cards";
import type { GameEvent, Side, State, Where } from "./game/engine";

export interface Names { you: boolean; plural: boolean; name: string; owner: string }

/** Turn one event into a sentence. `st` is the state just before the action. */
export function describe(e: GameEvent, st: State, n: [Names, Names]): string | null {
  const who = (s: Side) => n[s].name;
  const verb = (s: Side, you: string, they: string) => (n[s].plural ? you : they);
  const thing = (w: Where) => {
    if (w.slot === "player") return n[w.side].you ? "you" : n[w.side].plural ? n[w.side].name.toLowerCase() : "the computer";
    const id = st.players[w.side].slots[w.slot].card;
    return id ? CARD[id].name : "a blank card";
  };
  switch (e.e) {
    case "play": return `${who(e.side)} put ${CARD[e.card].name} in play.`;
    case "return": return e.forced ? `${CARD[e.card].name} goes back to ${n[e.side].owner} hand.` : `${who(e.side)} picked ${CARD[e.card].name} back up.`;
    case "shuffle": return `${n[e.side].owner} discards were shuffled back into the deck.`;
    case "refresh": return `${who(e.side)} drew ${CARD[e.to].name}.`;
    case "use": return e.at.slot === "player" ? `${who(e.side)} used ${CARD[e.card].name}.` : `${who(e.side)} used ${CARD[e.card].name} on ${thing(e.at)}.`;
    case "attack": return `${CARD[e.card].name} attacks ${thing(e.at)}.`;
    case "heal": return `${who(e.at.side)} ${verb(e.at.side, "heal", "heals")} ${e.amount}.`;
    case "saved": return `${CARD[e.card].name} used up a life and hangs on.`;
    case "down": return `${CARD[e.card].name} is out. The card goes blank.`;
    case "over": return e.winner === "draw" ? "It's a draw." : `${who(e.winner)} ${verb(e.winner, "win", "wins")}!`;
    default: return null;
  }
}
