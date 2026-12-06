"use client";

import Link from "next/link";
import InkOrbitHero from "@/components/ui/ink-orbit-hero";

export default function InkOrbitHeroPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "clamp(20px, 4vw, 56px)", background: "#0b0b0b", color: "#f4f4f4" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#a1a1aa", textDecoration: "none", fontSize: 13 }}>← All components</Link>
        <header style={{ margin: "30px 0 24px" }}>
          <p style={{ color: "#a1a1aa", fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase" }}>Hero / Generative canvas</p>
          <h1 style={{ fontSize: "clamp(34px, 5vw, 56px)", margin: "10px 0", fontWeight: 500 }}>Ink Orbit Hero</h1>
          <p style={{ maxWidth: 680, color: "#a1a1aa", lineHeight: 1.7 }}>A responsive SaaS hero with an animated headline, workflow demo, and an interactive generative ink sculpture.</p>
        </header>
        <InkOrbitHero theme="dark" minHeight="620px" />
        <section style={{ marginTop: 24, padding: 22, border: "1px solid #292929", borderRadius: 12, background: "#111" }}>
          <h2 style={{ fontSize: 17, margin: "0 0 12px" }}>Usage</h2>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#c4c4c4", fontSize: 12, lineHeight: 1.7 }}>{'import InkOrbitHero from "@/components/ui/ink-orbit-hero";\n\n<InkOrbitHero theme="dark" />'}</pre>
        </section>
      </div>
    </main>
  );
}
