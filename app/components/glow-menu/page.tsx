import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { MenuBarDemo } from "./demo";

export default function GlowMenuPage() {
  return (
    <main className="min-h-screen bg-[var(--bjork-bg,#f7f3ea)] px-5 py-10 text-[var(--bjork-text,#171717)] sm:px-8 sm:py-16">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-14">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--bjork-text-muted,#666)] transition-colors hover:text-[var(--bjork-text,#171717)]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Component lab
          </Link>
          <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[var(--bjork-text-muted,#666)]">
            <Sparkles size={15} aria-hidden="true" />
            OXENN COMPONENTS
          </span>
        </header>

        <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 text-center">
          <span className="text-xs font-semibold tracking-[0.2em] text-[var(--bjork-accent,#ec7d43)]">
            NAVIGATION / GLOW MENU
          </span>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            Navigation with
            <span className="block text-[var(--bjork-accent,#ec7d43)]">
              a little glow.
            </span>
          </h1>
          <p className="max-w-xl text-base leading-7 text-[var(--bjork-text-muted,#666)]">
            A motion-driven menu with layered radial glows, an animated
            3D flip, and a controllable active destination.
          </p>
        </section>

        <section
          aria-label="Interactive Glow Menu preview"
          className="flex min-h-64 items-center justify-center rounded-3xl border border-[var(--bjork-border,#e8e1d7)] bg-[var(--bjork-surface,#fffcf6)] p-6 sm:p-12"
        >
          <MenuBarDemo />
        </section>

        <p className="text-center text-xs tracking-wide text-[var(--bjork-text-muted,#666)]">
          HOVER · SELECT · EXPLORE
        </p>
      </div>
    </main>
  );
}
