import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  base: "/learn-islam-app/",
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules\/(@?firebase|@firebase)\//.test(id)) return "firebase";
          if (/node_modules\/(react|react-dom|scheduler|wouter)\//.test(id)) return "react";
          if (/node_modules\/framer-motion\//.test(id)) return "motion";
          return undefined;
        },
      },
    },
  },
});
