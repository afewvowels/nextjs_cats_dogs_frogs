import type { Metadata } from "next";
import Footer from "@/components/Footer";
import CardGallery from "@/components/CardGallery";
import { COPIES, FACTIONS, FACTION_IDS } from "@/lib/game/cards";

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
      <CardGallery />
    </main>
    <Footer />
    </>
  );
}
