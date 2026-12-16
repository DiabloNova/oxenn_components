import Link from "next/link";
import ScrollGradientReveal from "@/components/ui/scroll-gradient-reveal";

const settings = {
  beforeColor: "#F7F3F0",
  afterColor: "#120A07",
  scrollLength: 3,
  waveHeight: 0.6,
  waveWidth: 0.25,
  wavePosition: 0.5,
  softness: 0.38,
  grain: 4,
  smoothness: 0.12,
  beforeText: "Scroll to",
  beforeText2: "reveal the glow",
  afterText: "Something new",
  afterText2: "is rising",
  fontSize: 56,
};

export default function ScrollGradientRevealPage() {
  return (
    <main style={{ minHeight: "100vh", color: "#f5f5f5", background: "#090b12" }}>
      <header style={{ position: "absolute", zIndex: 2, top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "24px clamp(20px, 5vw, 64px)", pointerEvents: "none" }}>
        <Link href="/" style={{ color: "#a1a1aa", textDecoration: "none", fontSize: 14, pointerEvents: "auto" }}>← All components</Link>
        <span style={{ color: "#a1a1aa", fontSize: 11, letterSpacing: ".16em" }}>SCROLL-DRIVEN / GRADIENT REVEAL</span>
      </header>
      <ScrollGradientReveal
        gradient={["#F1E3DC", "#D9A48C", "#B0603F", "#5E2A1B"]}
        {...settings}
      />
      <section style={{ minHeight: "65vh", display: "grid", placeContent: "center", textAlign: "center", padding: 32, background: "#120A07" }}>
        <p style={{ color: "#c08a72", fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase" }}>Scroll Gradient Reveal</p>
        <h1 style={{ fontSize: "clamp(36px, 7vw, 72px)", margin: "12px 0" }}>The reveal is complete.</h1>
        <p style={{ color: "#b8aaa4", maxWidth: 560, lineHeight: 1.7 }}>A scroll-driven gradient transition rendered with WebGL, with a lightweight colour-fade fallback when WebGL is unavailable.</p>
      </section>
      <section style={{ padding: "40px clamp(24px, 7vw, 88px)", background: "#090b12" }}>
        <h2 style={{ fontSize: 20 }}>Usage</h2>
        <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#c4c8d4", fontSize: 13, lineHeight: 1.7 }}>{`import ScrollGradientReveal from "@/components/ui/scroll-gradient-reveal";

<ScrollGradientReveal
  gradient={["#F1E3DC", "#D9A48C", "#B0603F", "#5E2A1B"]}
  beforeColor="#F7F3F0"
  afterColor="#120A07"
  scrollLength={3}
/>`}</pre>
      </section>
    </main>
  );
}
