import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import house from "./eslint/design-scale.mjs";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/components/**/*.tsx", "src/app/**/*.tsx"],
    plugins: { house },
    rules: { "house/design-scale": "error" },
  },
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["react", "react-dom", "next", "next/*", "three", "three/*", "@react-three/*", "@/components/*", "@/app/*"],
          message: "src/lib is pure rules so it stays testable without a browser. Do the drawing in src/components and pass plain data in.",
        }],
      }],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
