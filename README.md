

## Card Shuffle Deck

An interactive animated card stack built with React, TypeScript, Tailwind CSS, and Framer Motion. The reusable source is `components/ui/card-shuffle-deck.tsx`; its live showcase is `/components/card-shuffle-deck` and appears in the generated home navigation menu. It supports custom card content, autoplay, hover/focus pause, click and drag gestures, keyboard navigation, reduced-motion preferences, and light/dark/automatic themes. Framer Motion is already included in this repository's dependencies.

```tsx
import { CardShuffleDeck } from "@/components/ui/card-shuffle-deck";
<CardShuffleDeck autoPlay interval={2100} pauseOnHover interactive theme="auto" />
```
