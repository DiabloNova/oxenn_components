"use client"

import Link from "next/link"
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react"
import { MenuBarDemo } from "@/components/ui/glow-menu-demo"

export default function GlowMenuPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-7xl">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft size={16} /> Component lab
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs tracking-[0.16em] text-muted-foreground">
            <Sparkles size={14} /> NAVIGATION / 036
          </span>
        </header>

        <section className="pb-14 pt-20 sm:pt-28">
          <p className="mb-5 text-xs font-semibold tracking-[0.28em] text-muted-foreground">INTERACTIVE COMPONENT / 036</p>
          <h1 className="max-w-3xl text-5xl font-semibold tracking-tight sm:text-7xl">Glow Menu<span className="text-blue-500">.</span></h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
            An animated navigation bar with a layered 3D flip, vivid active-item glow, and a soft ambient gradient that responds to hover.
          </p>
        </section>

        <section aria-label="Glow Menu interactive demo" className="relative overflow-hidden rounded-[2rem] border border-border bg-card px-4 py-16 sm:px-8 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.10),transparent_55%)]" />
          <div className="relative flex min-h-32 w-full items-center justify-center">
            <MenuBarDemo />
          </div>
          <p className="relative mt-12 text-center text-xs tracking-wide text-muted-foreground">
            Select an item to change its active glow. Hover the navigation to reveal the ambient light.
          </p>
        </section>

        <section className="grid gap-8 border-b border-border py-12 md:grid-cols-3">
          <div><p className="text-xs tracking-[0.2em] text-muted-foreground">01 / MOTION</p><h2 className="mt-3 text-lg font-medium">Perspective flip</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">The front and reverse faces rotate on the X axis with a spring transition.</p></div>
          <div><p className="text-xs tracking-[0.2em] text-muted-foreground">02 / LIGHT</p><h2 className="mt-3 text-lg font-medium">Layered glow</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">Each item owns its radial gradient while the navigation surface adds a theme-aware ambient glow.</p></div>
          <div><p className="text-xs tracking-[0.2em] text-muted-foreground">03 / CONTROL</p><h2 className="mt-3 text-lg font-medium">Controlled selection</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">Pass the active label and an item callback to integrate the menu with application state.</p></div>
        </section>

        <section className="py-12">
          <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs tracking-[0.2em] text-muted-foreground">IMPLEMENTATION</p><h2 className="mt-2 text-2xl font-semibold">Ready to integrate</h2></div><a href="https://www.npmjs.com/package/framer-motion" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">Framer Motion <ArrowUpRight size={15} /></a></div>
          <pre className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card p-5 text-sm leading-7"><code>{'import { MenuBar } from "@/components/ui/glow-menu"\nimport { Home, Bell, Settings, User } from "lucide-react"\n\n<MenuBar\n  items={menuItems}\n  activeItem={activeItem}\n  onItemClick={setActiveItem}\n/>'}</code></pre>
          <p className="mt-5 text-sm text-muted-foreground">Dependencies: <code>framer-motion</code>, <code>lucide-react</code>, <code>next-themes</code>. The project already provides the <code>cn</code> utility, Tailwind CSS, TypeScript, and the <code>@/components/ui</code> alias.</p>
        </section>
      </div>
    </main>
  )
}
