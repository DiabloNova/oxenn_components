import Link from "next/link";
import HeroGeometric from "@/components/ui/hero-geometric";

export default function HeroGeometricPage() {
  return (
    <main className="min-h-screen bg-[#f7f3ea] px-5 py-8 text-neutral-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm text-neutral-500 transition-colors hover:text-neutral-900">
          ← All components
        </Link>
        <header className="py-8 sm:py-12">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-blue-600">
            Background / WebGL shader
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Hero Geometric
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-neutral-600">
            An animated, dithered geometric gradient with a subtle noise field,
            diagonal color transitions, and motion-ready hero typography.
          </p>
        </header>
        <section aria-label="Hero Geometric live preview" className="relative isolate min-h-[640px] overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
          <HeroGeometric
            headingLevel={2}
            headingLevel={2}
            title1="Design in motion"
            title2="Build with clarity"
            description="A minimal geometric hero backed by an animated gradient shader."
          />
        </section>
        <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Usage</h2>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-neutral-950 p-4 text-sm leading-6 text-neutral-100">
            <code>{`import HeroGeometric from "@/components/ui/hero-geometric";

<HeroGeometric
            headingLevel={2}
  title1="Design in motion"
  title2="Build with clarity"
  description="A minimal geometric hero backed by an animated gradient shader."
  speed={1}
  color1="#3B82F6"
  color2="#F0F9FF"
/>`}</code>
          </pre>
          <p className="mt-4 text-sm leading-6 text-neutral-600">
            Required packages: <code>three</code>, <code>framer-motion</code>,
            and <code>@react-three/fiber</code>. The component uses the existing
            <code> @/lib/utils </code> cn helper and needs no context provider or
            external image assets.
          </p>
        </section>
      </div>
    </main>
  );
}
