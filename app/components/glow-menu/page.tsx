import { MenuBarDemo } from "./demo"

export default function GlowMenuPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-16">
      <section className="flex w-full max-w-3xl flex-col items-center gap-8">
        <div className="text-center">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-muted-foreground">Navigation</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">Glow Menu</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">An animated navigation bar with glowing active states and a 3D flip hover interaction.</p>
        </div>
        <MenuBarDemo />
      </section>
    </main>
  )
}
