import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": "warn",
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-explicit-any": "off",
      // eslint-config-next 16 ships eslint-plugin-react-hooks 7, whose
      // recommended set adds React Compiler diagnostics. The app does not use
      // the React Compiler, and the existing code (64 sites when this was
      // written) predates these rules; rewriting those effects is a behaviour
      // change, so it is left to a separate pass. The classic rules
      // (rules-of-hooks, exhaustive-deps) stay on.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/immutability": "off",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
  // `next lint` only looked at the app's own folders; the ESLint CLI lints
  // everything, so keep build output and generated files out.
  globalIgnores([
    ".next/**",
    ".open-next/**",
    ".wrangler/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "cloudflare-env.d.ts",
  ]),
]);

export default eslintConfig;
