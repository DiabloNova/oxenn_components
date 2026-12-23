"use client";

import { useState } from "react";
import { LiquidGlassTabBar } from "@/components/ui/liquid-glass-tab-bar";

export default function LiquidGlassTabBarDemo() {
  const [activeIndex, setActiveIndex] = useState(0);
  const labels: [string, string, string] = ["Home", "Analytics", "Account"];

  return (
    <div className="w-full">
      <LiquidGlassTabBar
        labels={labels}
        defaultIndex={activeIndex}
        onChange={setActiveIndex}
        className="!h-[min(520px,65vh)]"
      />
      <p className="mt-4 text-center text-xs tracking-wide text-muted-foreground" aria-live="polite">
        Active tab: {labels[activeIndex]}
      </p>
    </div>
  );
}
