# Cats, Dogs & Frogs

A browser demo of a two-player card game designed for e-ink cards: three cards each, tapped together to attack, with one deck device in the middle. Play the computer, or watch it play itself. Every card is at `/cards`.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000. There is no database, no server code and no environment variables: every page is static.

| Command | What it does |
|---|---|
| `npm run build` | Production build |
| `npm test` | Rules and computer player tests |
| `npm run balance` | Plays 200 matches per pairing and prints win rates. `npm run balance -- 500 hard` for more, tougher games |

## The rules

- 15 health, and 3 cards in total per player, whether in hand or in play. Hands are face up. The play area starts empty, and creatures go there from the hand.
- Once per turn, tap the deck to swap a card in your hand or fill a blank one. It deals from your own 20-card deck, which reshuffles when it runs out.
- Play and attack with as many creatures as you like. Creatures block attacks on their player. The attacker picks the target.
- A used ability or buff goes blank and can't be filled until your next turn. So does a creature that runs out of defense.
- An undamaged creature can go back to your hand during your turn.

These parts were added to make the demo playable, and are switches in `RULES` in `lib/game/engine.ts`:

- `hitBack`: a creature that is attacked deals its damage back.
- `arriveTired`: creatures can't attack the turn they are played (Pounce can).
- `deploys`: how many creatures you can put in play each turn. 3, so no limit.
- `firstPlayerDraws`: off, so whoever goes first has no deck tap on turn one.

## Where things are

| Path | What |
|---|---|
| `lib/game/cards.ts` | All 30 cards, creature powers, deck lists. Change numbers here, then run `npm run balance` |
| `lib/game/engine.ts` | The rules, as pure functions with a seeded shuffle |
| `lib/game/ai.ts` | The computer player. It sees both open hands but never the deck order |
| `lib/art.ts` | Card art, drawn in code and dithered to black and white |
| `components/Table.tsx` | The match screen |
| `components/Discards.tsx` | Looking through a discard pile |
| `components/EinkCard.tsx` | One card: shell, screen, refresh flash and ghosting |

Fonts are in `app/fonts`: Magic Pixel for titles (always lowercase) and numbers, Super Kiddy Sans for everything else. Both are licensed from Envato, not open source.

The 2021 card editor (Next.js 11 and Firebase) is in the git history at `f66bec3`.
