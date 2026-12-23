"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import Rules from "./Rules";

const PAGES = [["/cards", "Cards"], ["/about", "About"]] as const;

export default function Nav() {
  const path = usePathname();
  const rules = useRef<HTMLDialogElement>(null);
  return (
    <>
      <nav className="top">
        <Link href="/" className="brand">Cats, Dogs &amp; Frogs</Link>
        <button type="button" onClick={() => { rules.current?.showModal(); rules.current?.scrollTo(0, 0); }}>How to play</button>
        {PAGES.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
      </nav>
      <dialog ref={rules} className="sheet" onClick={(e) => { if (e.target === rules.current) rules.current?.close(); }}>
        <Rules /><button type="button" className="go" onClick={() => rules.current?.close()}>Got it</button>
      </dialog>
    </>
  );
}
