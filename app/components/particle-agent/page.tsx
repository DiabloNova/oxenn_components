import type { Metadata } from "next";
import Link from "next/link";
import ParticleAgentDemo from "./demo";

export const metadata: Metadata = {
  title: "Particle Agent",
  description:
    "A WebGL particle figure that visualizes an AI agent listening, thinking, reading, and speaking.",
};

export default function ParticleAgentPage() {
  return (
    <main className="min-h-screen bg-[#07070b] text-white">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/" className="text-sm text-white/60 transition-colors hover:text-white">
          ← All components
        </Link>
        <span className="text-[11px] tracking-[0.16em] text-white/40">
          PARTICLE AGENT / WEBGL
        </span>
      </header>
      <ParticleAgentDemo />
    </main>
  );
}
