export type Faction = "cats" | "dogs" | "frogs";
export type Kind = "creature" | "ability" | "buff";

/** Built-in creature powers. The wording players see is in KEYWORDS. */
export type Keyword = "pounce" | "sneak" | "ninelives" | "guard" | "pack" | "tongue" | "toxic" | "grow" | "song";

/** What an ability or buff does when it is tapped on its target. */
export type Effect =
  | { do: "damage"; amount: number }
  | { do: "damageAll"; amount: number; heal: number }
  | { do: "bounce" }
  | { do: "stun"; amount: number }
  | { do: "redraw"; heal: number }
  | { do: "buff"; attack: number; defense: number; mend?: boolean; gives?: Keyword };

/** Where an ability or buff may be tapped. */
export type Target = "enemy-creature" | "own-creature" | "enemy-player" | "own-blank";

export interface CardDef {
  id: string;
  faction: Faction;
  kind: Kind;
  name: string;
  attack: number;
  defense: number;
  keyword?: Keyword;
  effect?: Effect;
  target?: Target;
  /** Rules text for abilities and buffs. Creatures use their keyword's text. */
  text?: string;
  flavor: string;
}

export const KEYWORDS: Record<Keyword, { name: string; text: string }> = {
  pounce: { name: "Pounce", text: "Can attack the turn it lands." },
  sneak: { name: "Sneak", text: "Can attack the player past blockers." },
  ninelives: { name: "Nine lives", text: "The first time it would go down, it stays at 1." },
  guard: { name: "Guard", text: "Enemies must attack this first." },
  pack: { name: "Pack", text: "+1 attack while another dog is in play." },
  tongue: { name: "Long tongue", text: "Takes no damage back when it attacks." },
  toxic: { name: "Toxic", text: "Takes out any creature it damages." },
  grow: { name: "Grows", text: "+1/+1 at the start of each of your turns." },
  song: { name: "Rain song", text: "You heal 1 at the start of each of your turns." },
};

const c = (faction: Faction, id: string, name: string, attack: number, defense: number, keyword: Keyword | undefined, flavor: string): CardDef =>
  ({ id, faction, kind: "creature", name, attack, defense, keyword, flavor });
const t = (faction: Faction, kind: "ability" | "buff", id: string, name: string, target: Target, effect: Effect, text: string, flavor: string): CardDef =>
  ({ id, faction, kind, name, attack: 0, defense: 0, target, effect, text, flavor });

export const CARDS: CardDef[] = [
  c("cats", "alley-scrapper", "Alley Scrapper", 3, 2, "pounce", "Owns this street and the next one."),
  c("cats", "window-watcher", "Window Watcher", 2, 5, undefined, "Has seen everything. Approves of none of it."),
  c("cats", "midnight-prowler", "Midnight Prowler", 3, 2, "sneak", "You heard nothing. Exactly."),
  c("cats", "boxed-loaf", "Boxed Loaf", 1, 7, undefined, "If it fits, it holds the line."),
  c("cats", "old-marmalade", "Old Marmalade", 3, 3, "ninelives", "On life six. Not worried."),
  c("cats", "hallway-racer", "Hallway Racer", 4, 1, "pounce", "It is 3 a.m. It is time."),
  t("cats", "ability", "hairball", "Hairball", "enemy-creature", { do: "damage", amount: 3 }, "Deal 3 damage to an enemy creature.", "Always on the good rug."),
  t("cats", "ability", "off-the-shelf", "Off the Shelf", "enemy-creature", { do: "bounce" }, "Send an enemy creature back to its owner's hand.", "Maintains eye contact throughout."),
  t("cats", "buff", "catnip", "Catnip", "own-creature", { do: "buff", attack: 2, defense: 1 }, "Give your creature +2 attack and +1 defense.", "For medicinal zooming."),
  t("cats", "buff", "sunbeam", "Sunbeam", "own-creature", { do: "buff", attack: 1, defense: 1, mend: true }, "Fully heal your creature and give it +1/+1.", "Moves every hour. So does the cat."),

  c("dogs", "good-boy", "Good Boy", 2, 5, "guard", "Yes he is."),
  c("dogs", "porch-barker", "Porch Barker", 3, 3, undefined, "The mail has been repelled again."),
  c("dogs", "sled-pair", "Sled Pair", 2, 4, "pack", "One steers. Neither knows which."),
  c("dogs", "couch-bear", "Couch Bear", 2, 6, undefined, "Ninety pounds of lap dog."),
  c("dogs", "ball-chaser", "Ball Chaser", 3, 2, "pack", "Throw it. Throw it. Throw it."),
  c("dogs", "junkyard-duchess", "Junkyard Duchess", 4, 3, undefined, "All of this is hers."),
  t("dogs", "ability", "fetch", "Fetch", "own-blank", { do: "redraw", heal: 1 }, "Tap one of your blank cards to fill it right now. Heal 1.", "Brought back something, anyway."),
  t("dogs", "ability", "big-bark", "Big Bark", "enemy-creature", { do: "stun", amount: 1 }, "Deal 1 damage to an enemy creature. It can't attack next turn.", "The vacuum started it."),
  t("dogs", "buff", "spiked-collar", "Spiked Collar", "own-creature", { do: "buff", attack: 1, defense: 2 }, "Give your creature +1 attack and +2 defense.", "Fashion, mostly."),
  t("dogs", "buff", "belly-rub", "Belly Rub", "own-creature", { do: "buff", attack: 1, defense: 1, mend: true }, "Fully heal your creature and give it +1/+1.", "The leg is going. Do not stop."),

  c("frogs", "lily-lurker", "Lily Lurker", 2, 3, "tongue", "Two eyes above the water. That's all you get."),
  c("frogs", "dart-frog", "Dart Frog", 1, 3, "toxic", "Small. Bright. Do not lick."),
  c("frogs", "bog-bouncer", "Bog Bouncer", 3, 4, undefined, "Checks IDs at the lily pad."),
  c("frogs", "tadpole-trio", "Tadpole Trio", 1, 3, "grow", "Legs pending."),
  c("frogs", "rain-singer", "Rain Singer", 2, 5, "song", "Same song every night. Still a hit."),
  c("frogs", "bullfrog-baron", "Bullfrog Baron", 4, 3, undefined, "Inherited the pond. Will not discuss it."),
  t("frogs", "ability", "tongue-lash", "Tongue Lash", "enemy-creature", { do: "damage", amount: 3 }, "Deal 3 damage to an enemy creature.", "Faster than an apology."),
  t("frogs", "ability", "downpour", "Downpour", "enemy-player", { do: "damageAll", amount: 1, heal: 3 }, "Deal 1 damage to every enemy creature. Heal 3.", "Lovely weather, if you're a frog."),
  t("frogs", "buff", "lily-pad", "Lily Pad", "own-creature", { do: "buff", attack: 0, defense: 3 }, "Give your creature +3 defense.", "Seats one. Floats most."),
  t("frogs", "buff", "slime-coat", "Slime Coat", "own-creature", { do: "buff", attack: 1, defense: 0, gives: "toxic" }, "Give your creature +1 attack and Toxic.", "It's a skincare thing."),
];

export const CARD: Record<string, CardDef> = Object.fromEntries(CARDS.map((x) => [x.id, x]));

export const FACTIONS: Record<Faction, { name: string; one: string; style: string }> = {
  cats: { name: "Cats", one: "cat", style: "Fast and sneaky. Cats hit the turn they land and slip past blockers, but most of them can't take a punch." },
  dogs: { name: "Dogs", one: "dog", style: "Sturdy and loyal. Dogs hit harder together, guard each other, and fetch new cards when one goes blank." },
  frogs: { name: "Frogs", one: "frog", style: "Patient and slippery. Frogs heal, grow, and take down creatures much bigger than they are." },
};
export const FACTION_IDS: Faction[] = ["cats", "dogs", "frogs"];

/** Two of every card in the faction: a 20-card deck. */
export const COPIES = 2;
export const deckList = (f: Faction): string[] =>
  CARDS.filter((x) => x.faction === f).flatMap((x) => Array<string>(COPIES).fill(x.id));
