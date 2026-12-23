import type { Metadata } from "next";
import Footer from "@/components/Footer";

export const metadata: Metadata = { title: "About", description: "Where Cats, Dogs & Frogs came from." };

export default function About() {
  return (
    <>
    <main className="about">
      <h1>About</h1>
      <p>Cats, Dogs &amp; Frogs is a card game I&apos;ve been tinkering with on and off since 2021. The idea is a deck made of tiny <span className="nowrap">e-ink</span> screens instead of paper: you only ever hold three cards, and each one redraws itself when you tap it on the deck.</p>
      <p>Tapping is the whole game. Tap a creature against another to attack, tap a buff onto a friend, tap the deck for something new. A used card goes blank until it&apos;s filled again.</p>
      <p>This site is a live demo of those rules, so you can try them without any hardware. The art is drawn in code and reduced to pure black and white, the way an <span className="nowrap">e-ink</span> screen would show it. You can play the computer, or sit back and watch it play itself.</p>
      <p>I&apos;m Keith, and you can see more of my projects at <a href="https://keithbsmith.com">keithbsmith.com</a>.</p>
    </main>
    <Footer />
    </>
  );
}
