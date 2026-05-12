import type { Plugin } from "vite";
import type { Spec, JsonPatch } from "@json-render/core";
import { samples } from "../samples/specs";

/**
 * Convert a complete Spec into a sequence of RFC 6902 "add" patches that, when
 * applied in order, reconstruct the spec. The order walks the element tree
 * from root downward so the renderer can show structure first and detail
 * later — the same shape an LLM would naturally produce.
 */
function specToPatches(spec: Spec): JsonPatch[] {
  const patches: JsonPatch[] = [];

  patches.push({ op: "add", path: "/root", value: spec.root });
  patches.push({ op: "add", path: "/elements", value: {} });

  const visited = new Set<string>();
  const queue: string[] = [spec.root];

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);

    const element = spec.elements[id];
    if (!element) continue;

    patches.push({
      op: "add",
      path: `/elements/${jsonPointerEscape(id)}`,
      value: element,
    });

    const children = Array.isArray(element.children) ? element.children : [];
    for (const child of children) {
      if (typeof child === "string") queue.push(child);
    }
  }

  // Anything left in elements (orphans, non-tree-reachable) — append last.
  for (const [id, element] of Object.entries(spec.elements)) {
    if (visited.has(id)) continue;
    patches.push({
      op: "add",
      path: `/elements/${jsonPointerEscape(id)}`,
      value: element,
    });
  }

  return patches;
}

function jsonPointerEscape(segment: string): string {
  return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}

export function streamingSpecPlugin(): Plugin {
  return {
    name: "json-render-streaming-spec",
    configureServer(server) {
      server.middlewares.use("/api/spec", async (req, res) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const id = url.searchParams.get("id");
        const delayMs = Number(url.searchParams.get("delay") ?? "120");

        const sample = samples.find((s) => s.id === id);
        if (!sample) {
          res.statusCode = 404;
          res.setHeader("content-type", "application/json");
          res.end(
            JSON.stringify({
              error: "unknown sample",
              available: samples.map((s) => s.id),
            }),
          );
          return;
        }

        res.statusCode = 200;
        res.setHeader("content-type", "application/x-ndjson; charset=utf-8");
        res.setHeader("cache-control", "no-store");
        // Disable any buffering proxies if present.
        res.setHeader("x-accel-buffering", "no");

        const patches = specToPatches(sample.spec);

        for (const patch of patches) {
          // Each patch is one NDJSON line; this matches what
          // createSpecStreamCompiler expects to consume.
          res.write(JSON.stringify(patch) + "\n");
          if (delayMs > 0) {
            await new Promise((r) => setTimeout(r, delayMs));
          }
        }

        res.end();
      });
    },
  };
}
