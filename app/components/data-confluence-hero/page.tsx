import Link from "next/link";
import DataConfluenceHeroDemo from "./demo";

export default function DataConfluenceHeroPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-6 sm:px-10 lg:px-16">
        <Link href="/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">← All components</Link>
        <span className="text-[10px] tracking-[0.16em] text-muted-foreground">DATA CONFLUENCE / HERO</span>
      </header>
      <DataConfluenceHeroDemo />
    </main>
  );
}
