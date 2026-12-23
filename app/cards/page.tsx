import type { Metadata } from "next";
import Footer from "@/components/Footer";
import EinkCard from "@/components/EinkCard";
import { CARDS, COPIES, FACTIONS, FACTION_IDS } from "@/lib/game/cards";

export const metadata: Metadata = { title: "All the cards", description: "Every card in the cat, dog and frog decks." };

export default function Cards() {
  return (
    <>
    <main className="gallery">
      <header>
        <h1>All the cards</h1>
        <p>Each deck is {COPIES * 10} cards: {COPIES} copies of everything in its section.</p>
        <nav aria-label="Factions">{FACTION_IDS.map((f) => <a key={f} href={`#${f}`} className={f}>{FACTIONS[f].name}</a>)}</nav>
      </header>
      {FACTION_IDS.map((f) => (
        <section key={f} id={f} aria-labelledby={`${f}-title`}>
          <div className="faction-head"><h2 id={`${f}-title`}>{FACTIONS[f].name}</h2><p>{FACTIONS[f].style}</p></div>
          <ul>
            {CARDS.filter((c) => c.faction === f).map((c) => (
              <li key={c.id}><EinkCard faction={f} face={{ card: c.id }} />{c.keyword || c.text ? <p>{c.flavor}</p> : null}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
    <Footer />
    </>
  );
}
