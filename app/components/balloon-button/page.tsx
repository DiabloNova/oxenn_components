"use client";

import Link from "next/link";
import { BalloonButton } from "@/components/ui/balloon-button";

const usage = `import { BalloonButton } from "@/components/ui/balloon-button";

<BalloonButton
  label="Get started"
  color="#7c3aed"
  radius={18}
  puff={0.7}
  creaseSpacing={14}
  creaseDepth={0.4}
  bounce={0.2}
/>`;

export default function BalloonButtonPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "clamp(24px, 5vw, 64px)", color: "#f5f5f5", background: "#09090b" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#a1a1aa", textDecoration: "none", fontSize: 14 }}>← All components</Link>
        <header style={{ margin: "36px 0 32px" }}>
          <p style={{ color: "#c4b5fd", fontSize: 12, letterSpacing: ".16em", textTransform: "uppercase" }}>Interactive · WebGL · Three.js</p>
          <h1 style={{ fontSize: "clamp(40px, 7vw, 72px)", lineHeight: 1, margin: "12px 0" }}>Balloon Button</h1>
          <p style={{ maxWidth: 680, color: "#a1a1aa", lineHeight: 1.8 }}>A tactile, inflatable button rendered with a custom Three.js shader. Press it to create a soft dent, rolling folds, a responsive highlight, and a springy release.</p>
        </header>

        <section aria-label="Balloon button examples" style={{ display: "grid", gap: 24, padding: "48px 24px", border: "1px solid #27272a", borderRadius: 24, background: "radial-gradient(ellipse at 50% 0%, #27203d 0%, #111114 58%, #0c0c0e 100%)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 32, minHeight: 130 }}>
            <BalloonButton label="Balloon Button" color="#7c3aed" />
            <BalloonButton label="Press me" color="#db2777" radius={24} puff={0.85} bounce={0.35} />
            <BalloonButton label="Continue" color="#0d9488" radius={12} puff={0.55} creaseSpacing={18} />
          </div>
          <p style={{ margin: 0, color: "#a1a1aa", textAlign: "center", fontSize: 13 }}>Click, tap, or focus and press Enter / Space. Each button responds at the point of contact.</p>
        </section>

        <section style={{ marginTop: 28, padding: 24, borderRadius: 16, background: "#111114", border: "1px solid #27272a" }}>
          <h2 style={{ fontSize: 18, margin: "0 0 12px" }}>Usage</h2>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#c4b5d4", fontSize: 13, lineHeight: 1.7 }}>{usage}</pre>
        </section>

        <section style={{ marginTop: 20, padding: 24, borderRadius: 16, background: "#111114", border: "1px solid #27272a" }}>
          <h2 style={{ fontSize: 18, margin: "0 0 14px" }}>Props</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead><tr style={{ color: "#a1a1aa" }}>{["Prop", "Default", "Description"].map((item) => <th key={item} style={{ padding: "10px 12px", borderBottom: "1px solid #3f3f46" }}>{item}</th>)}</tr></thead>
              <tbody>
                {[
                  ["label", '"Balloon Button"', "Visible and accessible button text."],
                  ["color", '"#000000"', "Balloon fill; any CSS color supported by Three.js."],
                  ["radius", "18", "Corner radius in CSS pixels."],
                  ["puff", "0.7", "Inflation amount relative to half the button height."],
                  ["creaseSpacing", "14", "Distance between folds along the edge, in pixels."],
                  ["creaseDepth", "0.4", "Depth of the pinched folds."],
                  ["bounce", "0.2", "Release overshoot, clamped from 0 to 0.9."],
                ].map(([name, value, description]) => <tr key={name}><td style={{ padding: "11px 12px", color: "#e4e4e7", borderBottom: "1px solid #27272a" }}><code>{name}</code></td><td style={{ padding: "11px 12px", color: "#c4b5fd", borderBottom: "1px solid #27272a" }}>{value}</td><td style={{ padding: "11px 12px", color: "#a1a1aa", borderBottom: "1px solid #27272a" }}>{description}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
