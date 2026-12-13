"use client";

import Link from "next/link";
import Demo from "./demo";

export default function OrbitCardsHeroPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "clamp(20px, 4vw, 56px)", background: "#0b0b0b", color: "#f4f4f4" }}>
      <div style={{ maxWidth: 1440, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#a1a1aa", textDecoration: "none", fontSize: 13 }}>
          ← All components
        </Link>
        <header style={{ margin: "30px 0 24px" }}>
          <p style={{ color: "#a1a1aa", fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase" }}>
            Hero / Animated interface
          </p>
          <h1 style={{ fontSize: "clamp(34px, 5vw, 56px)", margin: "10px 0", fontWeight: 500 }}>
            Orbit Cards Hero
          </h1>
          <p style={{ maxWidth: 680, color: "#a1a1aa", lineHeight: 1.7 }}>
            A responsive hero composition with an animated orbit of interface cards, embedded typefaces, and configurable copy.
          </p>
        </header>
        <div style={{ width: "100%", overflow: "hidden", borderRadius: 12, background: "#fbfaf7" }}>
          <Demo />
        </div>
        <section style={{ marginTop: 24, padding: 22, border: "1px solid #292929", borderRadius: 12, background: "#111" }}>
          <h2 style={{ fontSize: 17, margin: "0 0 12px" }}>Usage</h2>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#c4c4c4", fontSize: 12, lineHeight: 1.7 }}>{'import { OrbitHero } from "@/components/ui/orbit-cards-hero";\n\n<OrbitHero />'}</pre>
        </section>
      </div>
    </main>
  );
}
