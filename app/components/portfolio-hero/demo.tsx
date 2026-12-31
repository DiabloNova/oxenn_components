"use client";

import React from "react";
import Component from "@/components/ui/portfolio-hero";

export interface PortfolioHeroDemoProps {
  embedded?: boolean;
  scrollTargetId?: string;
}

export default function Demo({ embedded = false, scrollTargetId }: PortfolioHeroDemoProps) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@700&family=Antic&display=swap"
      />
      <div className="w-full">
        <Component embedded={embedded} scrollTargetId={scrollTargetId} />
      </div>
    </>
  );
}
