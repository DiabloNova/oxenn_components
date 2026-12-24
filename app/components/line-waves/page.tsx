"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, MousePointer2 } from "lucide-react";
import LineWaves from "@/components/ui/line-waves";

export default function LineWavesPage() {
  return (
    <main className="min-h-screen bg-[#080b12] px-5 py-8 text-white sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-7xl">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white">
            <ArrowLeft size={16} /> Component lab
          </Link>
          <span className="text-[10px] tracking-[0.18em] text-white/45">OXENN COMPONENTS</span>
          <a className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white" href="https://reactbits.dev/backgrounds/line-waves" target="_blank" rel="noreferrer">
            React Bits <ArrowUpRight size={13} />
          </a>
        </header>

        <section className="py-16 sm:py-24">
          <p className="mb-5 text-xs font-semibold tracking-[0.24em] text-[#a6c76a]">BACKGROUND / WEBGL</p>
          <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-7xl">Line Waves<span className="text-[#a6c76a]">.</span></h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-white/60 sm:text-lg">
            A responsive field of animated, color-cycling wave lines with subtle distortion, luminous highlights, and optional pointer interaction.
          </p>
        </section>

        <section aria-label="Line Waves live preview" className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0b111c] shadow-2xl shadow-black/30">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 text-[10px] font-semibold tracking-[0.16em] text-white/50">
            <span>LIVE PREVIEW</span>
            <span className="inline-flex items-center gap-2 font-normal tracking-normal"><MousePointer2 size={13} /> Move your pointer over the waves</span>
          </div>
          <div className="relative h-[420px] sm:h-[560px]">
            <LineWaves
              color1="#899306"
              color2="#477ce2"
              color3="#3d9d00"
              speed={0.4}
              lineCount={160}
              lineWidth={0.6}
              highlight={0.35}
              warpIntensity={0.2}
              rotation={145}
              enableMouseInteraction
              colorCycleSpeed={5}
              glow={0.75}
              brightness={0.65}
              highlightWidth={1.8}
              warpScale={1.85}
              edgeFade={0.23}
              mouseInfluence={0.7}
              clickRipple={false}
              intro
              lightMode
              opacity={1}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080b12]/70 to-transparent px-6 pb-6 pt-16">
              <p className="text-xs tracking-[0.18em] text-white/65">GENERATIVE MOTION · WEBGL 2</p>
            </div>
          </div>
        </section>

        <section className="grid gap-8 border-b border-white/10 py-12 md:grid-cols-3">
          <div><p className="text-xs tracking-[0.2em] text-white/40">01 / RENDERING</p><h2 className="mt-3 text-lg font-medium">GPU-powered</h2><p className="mt-2 text-sm leading-7 text-white/55">A WebGL 2 fragment shader draws the full scene in a single pass, with a pixel budget to limit high-density displays.</p></div>
          <div><p className="text-xs tracking-[0.2em] text-white/40">02 / INTERACTION</p><h2 className="mt-3 text-lg font-medium">Pointer-aware</h2><p className="mt-2 text-sm leading-7 text-white/55">Optional pointer lens distortion and click ripples respond to user input without adding React render work per frame.</p></div>
          <div><p className="text-xs tracking-[0.2em] text-white/40">03 / ACCESSIBILITY</p><h2 className="mt-3 text-lg font-medium">Motion-conscious</h2><p className="mt-2 text-sm leading-7 text-white/55">The animation honors reduced-motion preferences and pauses rendering when the canvas is off-screen or the document is hidden.</p></div>
        </section>

        <section className="py-12">
          <p className="text-xs tracking-[0.2em] text-white/40">IMPLEMENTATION</p>
          <h2 className="mt-2 text-2xl font-semibold">Ready to integrate</h2>
          <pre className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-7 text-white/75"><code>{'import LineWaves from "@/components/ui/line-waves";\n\n<div style={{ width: "100%", height: "600px", position: "relative" }}>\n  <LineWaves color1="#899306" color2="#477ce2" color3="#3d9d00"\n    speed={0.4} lineCount={160} enableMouseInteraction lightMode />\n</div>'}</code></pre>
          <p className="mt-5 text-sm text-white/50">Dependencies: React. Rendering requires WebGL 2; the component degrades to an empty transparent surface when WebGL 2 is unavailable. No additional package is required.</p>
        </section>
      </div>
    </main>
  );
}
