import Link from "next/link";
import { ArrowLeft, Check, Command, MousePointer2 } from "lucide-react";
import LiquidGlassTabBarDemo from "./demo";

export default function LiquidGlassTabBarPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-7xl">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-5">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft size={16} /> Component lab
          </Link>
          <span className="inline-flex items-center gap-2 text-[10px] tracking-[0.16em] text-muted-foreground">
            <Command size={14} /> OXENN COMPONENTS
          </span>
          <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <Check size={13} /> LIVE INTERACTION
          </span>
        </header>

        <section className="pb-12 pt-16 sm:pt-24">
          <p className="mb-5 text-xs font-semibold tracking-[0.24em] text-muted-foreground">NAVIGATION / LIQUID GLASS</p>
          <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-7xl">A softer way<br /><span className="font-serif font-normal italic">to move around.</span></h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
            A sculpted liquid-glass tab bar with a moving refractive lens, subtle depth, and a spring-driven active state.
          </p>
        </section>

        <section aria-label="Liquid Glass Tab Bar interactive demo" className="overflow-hidden rounded-[2rem] border border-border bg-card p-3 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3 border-b border-border px-3 pb-4 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">
            <span>INTERACTIVE PREVIEW</span>
            <span className="inline-flex items-center gap-2 font-normal tracking-normal"><MousePointer2 size={13} /> Select a tab to move the glass lens</span>
          </div>
          <div className="pt-4">
            <LiquidGlassTabBarDemo />
          </div>
        </section>

        <section className="grid gap-8 border-b border-border py-12 md:grid-cols-3">
          <div><p className="text-xs tracking-[0.2em] text-muted-foreground">01 / MATERIAL</p><h2 className="mt-3 text-lg font-medium">Refractive glass</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">Layered surfaces reproduce the background through the lens to create a dimensional glass effect.</p></div>
          <div><p className="text-xs tracking-[0.2em] text-muted-foreground">02 / MOTION</p><h2 className="mt-3 text-lg font-medium">Spring response</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">The lens retargets smoothly, including when a new tab is selected before the previous movement ends.</p></div>
          <div><p className="text-xs tracking-[0.2em] text-muted-foreground">03 / ACCESSIBILITY</p><h2 className="mt-3 text-lg font-medium">Reduced motion</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">The component respects the operating system reduced-motion preference and keeps visible keyboard focus.</p></div>
        </section>

        <section className="py-12">
          <p className="text-xs tracking-[0.2em] text-muted-foreground">IMPLEMENTATION</p>
          <h2 className="mt-2 text-2xl font-semibold">Ready to integrate</h2>
          <pre className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card p-5 text-sm leading-7"><code>{'import { LiquidGlassTabBar } from "@/components/ui/liquid-glass-tab-bar"\n\n<LiquidGlassTabBar\n  labels={["Home", "Analytics", "Account"]}\n  defaultIndex={0}\n  onChange={(index) => setActiveTab(index)}\n/>'}</code></pre>
          <p className="mt-5 text-sm text-muted-foreground">Dependencies: React. The project already provides Next.js, TypeScript, Tailwind CSS, and the <code>@/components/ui</code> alias. The Inter font is loaded from Google Fonts by the component stylesheet.</p>
          <a className="mt-5 inline-flex text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" href="https://21st.dev/@floodesign/components/liquid-glass-tab-bar" target="_blank" rel="noreferrer">Original component · @floodesign</a>
        </section>
      </div>
    </main>
  );
}
