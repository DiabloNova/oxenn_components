"use client";

import DataConfluenceHero from "@/components/ui/data-confluence-hero";

const settings = {
  tributaries: 11,
  flowSpeed: 1,
  groundPoints: 28,
  depthBlur: 11,
  glow: 1,
  cameraTravel: 950,
  showTags: true,
  accentColor: "#c4f03a",
};

export default function DataConfluenceHeroDemo(props: Partial<typeof settings> = {}) {
  const s = { ...settings, ...props };
  return (
    <main className="min-h-svh w-full bg-background" style={{ fontFamily: 'Manrope, system-ui, sans-serif' }}>
      <DataConfluenceHero
        className="min-h-svh"
        tributaries={s.tributaries}
        flowSpeed={s.flowSpeed}
        groundPoints={s.groundPoints}
        depthBlur={s.depthBlur}
        glow={s.glow}
        cameraTravel={s.cameraTravel}
        showTags={s.showTags}
        accentColor={s.accentColor}
      />
    </main>
  );
}
