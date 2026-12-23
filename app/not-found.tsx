import Link from "next/link";
export default function NotFound() {
  return <main className="lost"><h1>This card is blank</h1><p>There&apos;s no page here. <Link href="/">Go back to the game</Link></p></main>;
}
