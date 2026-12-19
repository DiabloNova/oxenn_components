"use client";

import { HorizonGlowHero } from "@/components/ui/horizon-glow-hero";

export default function HorizonGlowHeroDemo() {
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <HorizonGlowHero
        eyebrow="Your tools, docs and conversations"
        title="Finally in sync"
        className="h-svh"
      >
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="h-10 rounded-md bg-white px-5 text-sm font-medium text-black transition-opacity hover:opacity-90"
          >
            Get started
          </button>
          <button
            type="button"
            className="h-10 rounded-md border border-white/25 bg-white/5 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            Learn more
          </button>
        </div>
      </HorizonGlowHero>
    </div>
  );
}
