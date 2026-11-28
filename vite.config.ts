import { defineConfig, type Plugin } from "vite";
import { readdirSync, readFileSync } from "node:fs";
import { isMysterySource, readWebpDimensions } from "./scripts/mystery-images.mjs";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

// Generate dimensions and hashed asset URLs from the unchanged originals.
function mysteryArtworkPlugin(): Plugin {
  const publicId = "virtual:mystery-artwork";
  const resolvedId = "\0" + publicId;
  return {
    name: "rosarium-mystery-artwork",
    resolveId(id) { return id === publicId ? resolvedId : undefined; },
    load(id) {
      if (id !== resolvedId) return;
      const folder = path.resolve(import.meta.dirname, "attached_assets");
      const names = readdirSync(folder).filter(isMysterySource).sort();
      if (names.length !== 15) throw new Error(`Expected 15 mystery paintings; found ${names.length}`);
      const imports: string[] = [];
      const entries = names.map((name, i) => {
        const file = path.join(folder, name);
        this.addWatchFile(file);
        const { width, height } = readWebpDimensions(readFileSync(file));
        imports.push(`import art${i} from ${JSON.stringify("@assets/" + name)};`);
        return `${JSON.stringify(name)}: {src:art${i},width:${width},height:${height}}`;
      });
      return imports.join("\n") + "\nexport const mysteryArtwork = {" + entries.join(",") + "};";
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    mysteryArtworkPlugin(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          runtimeErrorOverlay(),
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  envDir: import.meta.dirname,
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'wouter', '@tanstack/react-query'],
          'vendor-ui': ['framer-motion', 'lucide-react', 'clsx', 'tailwind-merge'],
          'vendor-graphics': ['ogl'],
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
