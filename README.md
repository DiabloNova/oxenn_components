
## Hero Geometric

The Hero Geometric component is available at `/components/hero-geometric` and its reusable shadcn-style entry point is `components/ui/hero-geometric.tsx`.

It renders an animated WebGL gradient using React Three Fiber and Three.js, with optional animated headline and description content. The showcase route is registered automatically through `app/components/hero-geometric/component.json` and the generated component registry.

Install the runtime dependencies with `npm install @react-three/fiber three framer-motion`. The project already includes `three` and `framer-motion`; React Three Fiber is the additional dependency. The component relies on the existing `@/lib/utils` cn helper, and does not require providers or external image assets.
