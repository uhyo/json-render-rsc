import { useEffect, useRef, useState } from "react";
import {
  createSpecStreamCompiler,
  type Spec,
  type JsonPatch,
} from "@json-render/core";

export type StreamStatus = "idle" | "streaming" | "done" | "error";

export interface StreamingSpecState {
  spec: Spec | null;
  status: StreamStatus;
  patches: JsonPatch[];
  error: string | null;
}

const EMPTY: StreamingSpecState = {
  spec: null,
  status: "idle",
  patches: [],
  error: null,
};

/**
 * Fetches a streaming NDJSON patch stream from /api/spec and assembles it
 * incrementally with createSpecStreamCompiler. Each new patch produces a new
 * Spec object so React re-renders progressively.
 *
 * `runKey` is included in the dependency list so the caller can force a
 * replay (re-fetch) by bumping a counter.
 */
export function useStreamingSpec(
  id: string | null,
  runKey: number,
  delayMs = 150,
): StreamingSpecState {
  const [state, setState] = useState<StreamingSpecState>(EMPTY);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    if (!id) {
      setState(EMPTY);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      spec: { root: "", elements: {} },
      status: "streaming",
      patches: [],
      error: null,
    });

    const compiler = createSpecStreamCompiler<Spec>();

    (async () => {
      try {
        const res = await fetch(
          `/api/spec?id=${encodeURIComponent(id)}&delay=${delayMs}`,
          { signal: controller.signal },
        );
        if (!res.ok || !res.body) {
          throw new Error(`Stream request failed: ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const { result, newPatches } = compiler.push(chunk);
          if (newPatches.length > 0) {
            setState((prev) => ({
              spec: { ...result },
              status: "streaming",
              patches: [...prev.patches, ...newPatches],
              error: null,
            }));
          }
        }

        const finalSpec = compiler.getResult();
        setState((prev) => ({
          ...prev,
          spec: { ...finalSpec },
          status: "done",
        }));
      } catch (err) {
        if (controller.signal.aborted) return;
        setState((prev) => ({
          ...prev,
          status: "error",
          error: err instanceof Error ? err.message : String(err),
        }));
      }
    })();

    return () => controller.abort();
  }, [id, runKey, delayMs]);

  return state;
}
