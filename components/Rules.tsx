import { RULES } from "@/lib/game/engine";
import { KEYWORDS } from "@/lib/game/cards";

export default function Rules() {
  return (
    <div className="rules">
      <h2>How to play</h2>
      <p>You have {RULES.cards} e-ink cards, counting your hand and what you have in play, and {RULES.health} health. Take the other player to zero to win. Both hands are face up, so you can each see what is coming.</p>
      <h3>On your turn, in any order</h3>
      <ul>
        <li><b>Tap the deck once.</b> It swaps a card in your hand for a new one, or fills a blank card. The deck is shared, but it deals to you from your own 20 cards, and your discards get shuffled back in when they run out. Whoever goes first skips this on turn one.</li>
        <li><b>Put creatures in play</b> from your hand. They can attack from your next turn. While you have a creature in play, the other player can't attack you directly.</li>
        <li><b>Attack</b> with as many creatures as you like, once each. Click your creature, then its target. You choose where the damage goes, and a creature that gets attacked hits back.</li>
        <li><b>Use abilities and buffs.</b> Click the card, then its target. The card goes blank and can&apos;t be filled until your next turn.</li>
        <li><b>Pick a creature back up</b> if it has no damage. Any buffs on it wipe off.</li>
      </ul>
      <p>Damage stays on a creature. When its defense runs out, its card goes blank.</p>
      <h3>Creature powers</h3>
      <dl>{Object.values(KEYWORDS).map((k) => <div key={k.name}><dt>{k.name}</dt><dd>{k.text}</dd></div>)}</dl>
    </div>
  );
}
