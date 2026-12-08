import type { Metadata } from "next";
import HorizonGlowHeroDemo from "./demo";

export const metadata: Metadata = {
  title: "Horizon Glow Hero",
  description:
    "A scroll-driven planetary horizon hero with a glowing atmospheric rim, animated light streaks, and reduced-motion support.",
};

export default function HorizonGlowHeroPage() {
  return <main className="min-h-screen">{/* Showcase route for the reusable component. */}<HorizonGlowHeroDemo /></main>;
}
