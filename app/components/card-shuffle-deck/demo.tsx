"use client";
import React from "react";
import {CardShuffleDeck,type CardShuffleTheme} from "@/components/ui/card-shuffle-deck";
const settings={autoPlay:true,interval:2100,pauseOnHover:true,interactive:true,theme:"auto" as CardShuffleTheme};
const themes:CardShuffleTheme[]=["auto","light","dark"];
export default function CardShuffleDeckDemo(props:Partial<typeof settings>={}){const c={...settings,...props};const theme=themes.includes(c.theme)?c.theme:"auto";const interval=typeof c.interval==="number"&&Number.isFinite(c.interval)?Math.max(900,Math.min(c.interval,8000)):settings.interval;return <div className="flex min-h-[440px] w-full items-center justify-center p-6 sm:p-10"><CardShuffleDeck autoPlay={Boolean(c.autoPlay)} interval={interval} pauseOnHover={Boolean(c.pauseOnHover)} interactive={Boolean(c.interactive)} theme={theme}/></div>}
export {CardShuffleDeckDemo as Demo,CardShuffleDeckDemo as demo};
