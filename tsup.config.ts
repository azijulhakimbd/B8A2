import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm", "cjs"],
  target: "esnext",
  outDir: "dist",
  clean: true,
  bundle: true,
  splitting: false,
  sourcemap: true,
  esbuildOptions(options, context) {
    if (context.format === "esm") {
      // Shim require() for CJS dependencies in ESM output
      options.banner = {
        js: `
          import { createRequire } from 'module';
          const require = createRequire(import.meta.url);
        `,
      };
    }
  },
});
