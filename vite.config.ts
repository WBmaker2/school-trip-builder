import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/icon-192.svg", "icons/icon-512.svg"],
      manifest: {
        name: "현장체험학습 코스·안전·예산 기안서 빌더",
        short_name: "체험학습빌더",
        description:
          "학교 공문 기본계획서, 안전 매뉴얼, 실시간 예산·정산표, 배차·현장체크 및 한글(.hwpx)·안전교육(.pptx) 생성 웹앱",
        lang: "ko",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#F4F6F9",
        theme_color: "#1E3A8A",
        icons: [
          {
            src: "./icons/icon-192.svg",
            sizes: "192x192",
            type: "image/svg+xml",
            purpose: "any",
          },
          {
            src: "./icons/icon-512.svg",
            sizes: "512x512",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  build: {
    target: "es2022",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@google/genai")) return "genai";
          if (id.includes("node_modules/jszip") || id.includes("/services/hwpx/")) {
            return "hwpx";
          }
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/zod") ||
            id.includes("node_modules/lucide-react")
          ) {
            return "vendor";
          }
          return undefined;
        },
      },
    },
  },
});
