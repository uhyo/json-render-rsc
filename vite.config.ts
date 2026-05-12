import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { streamingSpecPlugin } from "./src/server/streaming-spec-plugin";

export default defineConfig({
  plugins: [react(), streamingSpecPlugin()],
  server: { port: 5173 },
});
