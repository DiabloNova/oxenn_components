import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  {
    // Keep the user-supplied Lunar Gravity Card source verbatim.
    // Its single upstream shader callback uses an explicit any; surface that as
    // a warning without weakening this rule for the rest of the repository.
    files: ["components/ui/lunar-gravity-card.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
];
