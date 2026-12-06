import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  base: "/naverwebtoon/",
  plugins: [vue(), react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        portfolio: fileURLToPath(new URL("./index.html", import.meta.url)),
        dongne: fileURLToPath(
          new URL("./showcases/dongne/index.html", import.meta.url),
        ),
        nonhee: fileURLToPath(
          new URL("./showcases/nonhee/index.html", import.meta.url),
        ),
        evidence: fileURLToPath(
          new URL("./showcases/evidence/index.html", import.meta.url),
        ),
      },
    },
  },
});
