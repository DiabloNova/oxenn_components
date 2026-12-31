"use client";

import * as React from "react";
import { StringField } from "@/components/ui/string-field";

const settings = {
  dark: true,
  glowOnDark: "#a3e635",
  glowOnLight: "#3f6212",
  gap: 22,
  reach: 70,
  push: 12,
  glow: 1,
  particles: 10,
  speed: 1,
  ambient: true,
};

const cards = [
  { label: "Pluck", text: "The nearest string lights up and carries particles." },
  { label: "Part", text: "Its neighbours lean away and catch the glow." },
  { label: "Calm", text: "Rest on a card and everything drifts in slow motion." },
];

export default function StringFieldDemo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };

  return (
    // Dark by default, where the glow reads best. Turn it off to follow the page.
    <div key={String(s.dark)} className={s.dark ? "dark w-full" : "w-full"}>
      <StringField
        color="var(--string-glow)"
        gap={s.gap}
        reach={s.reach}
        push={s.push}
        glow={s.glow}
        particles={s.particles}
        speed={s.speed}
        ambient={s.ambient}
        style={
          {
            "--glow-light": s.glowOnLight,
            "--glow-dark": s.glowOnDark,
          } as React.CSSProperties
        }
        className="flex min-h-screen w-full items-center bg-background text-foreground [--string-glow:var(--glow-light)] dark:[--string-glow:var(--glow-dark)]"
      >
        <div className="mx-auto w-full max-w-5xl px-6 py-20 sm:px-12">
          <h1 className="text-5xl font-medium tracking-tight sm:text-7xl">
            Pull a string.
            <br />
            <span className="text-[color:var(--string-glow)]">Feel it give.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
            A background that makes room for your cursor. Move across it, then let
            go.
          </p>
          <div className="mt-14 grid gap-3 sm:grid-cols-3">
            {cards.map((card) => (
              <div
                key={card.label}
                data-calm
                className="rounded-lg border border-border bg-card p-5 text-card-foreground"
              >
                <h2 className="text-sm font-medium">{card.label}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {card.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </StringField>
    </div>
  );
}
