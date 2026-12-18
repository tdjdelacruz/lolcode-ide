import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const corePath = fileURLToPath(
  new URL("./packages/language-core/src", import.meta.url),
);

// The web app lives in apps/web; the language core is consumed straight from
// source through the `@lolcode/language-core` alias (mirrored in tsconfig.json).
export default defineConfig({
  root: "apps/web",
  // Relative asset URLs so the build works from any sub-path, e.g. GitHub
  // Pages at https://<user>.github.io/lolcode-ide/.
  base: "./",
  plugins: [react()],
  resolve: {
    alias: { "@lolcode/language-core": corePath },
  },
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
  },
});
