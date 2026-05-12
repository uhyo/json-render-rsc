import { useMemo, useState } from "react";
import { JSONUIProvider, Renderer } from "@json-render/react";
import type { Spec } from "@json-render/core";
import { registry } from "../render/registry";
import { samples } from "../samples/specs";
import { useStreamingSpec } from "./use-streaming-spec";

function isRenderable(spec: Spec | null): boolean {
  return !!spec && !!spec.root && !!spec.elements?.[spec.root];
}

export function App() {
  const [selectedId, setSelectedId] = useState<string>(samples[0]!.id);
  const [runKey, setRunKey] = useState(0);
  const [delayMs, setDelayMs] = useState(150);

  const { spec, status, patches, error } = useStreamingSpec(
    selectedId,
    runKey,
    delayMs,
  );

  const selected = useMemo(
    () => samples.find((s) => s.id === selectedId)!,
    [selectedId],
  );

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>json-render streaming demo</h1>
          <p className="app-sub">
            JSON spec arrives over the network as RFC 6902 patches. The
            renderer fills in as patches land — no full reload, no flash.
          </p>
        </div>
      </header>

      <nav className="sample-bar">
        {samples.map((s) => (
          <button
            key={s.id}
            className={`sample-tab${s.id === selectedId ? " active" : ""}`}
            onClick={() => {
              setSelectedId(s.id);
              setRunKey((k) => k + 1);
            }}
          >
            {s.name}
          </button>
        ))}
        <div className="sample-actions">
          <label className="delay-label">
            delay&nbsp;
            <input
              type="range"
              min={0}
              max={500}
              step={25}
              value={delayMs}
              onChange={(e) => setDelayMs(Number(e.target.value))}
            />
            <span className="delay-value">{delayMs}ms</span>
          </label>
          <button className="replay" onClick={() => setRunKey((k) => k + 1)}>
            ▶ Replay stream
          </button>
        </div>
      </nav>

      <main className="app-main">
        <section className="render-pane">
          <div className="pane-header">
            <span className="pane-title">{selected.name}</span>
            <span className={`status status-${status}`}>{status}</span>
          </div>
          <div className="pane-body">
            <p className="muted small">{selected.description}</p>
            {error ? (
              <div className="error">Error: {error}</div>
            ) : isRenderable(spec) ? (
              <JSONUIProvider registry={registry} initialState={{}}>
                <Renderer
                  spec={spec!}
                  registry={registry}
                  loading={status === "streaming"}
                />
              </JSONUIProvider>
            ) : status === "streaming" ? (
              <div className="skeleton-root">
                <div className="skeleton skeleton-line" style={{ width: "40%" }} />
                <div className="skeleton skeleton-line" style={{ width: "85%" }} />
                <div className="skeleton skeleton-line" style={{ width: "70%" }} />
              </div>
            ) : (
              <div className="placeholder">Pick a sample to start streaming.</div>
            )}
          </div>
        </section>

        <section className="patches-pane">
          <div className="pane-header">
            <span className="pane-title">Patch stream</span>
            <span className="muted small">{patches.length} applied</span>
          </div>
          <ol className="patches">
            {patches.map((p, i) => (
              <li key={i} className={`patch patch-${p.op}`}>
                <code className="patch-op">{p.op}</code>
                <code className="patch-path">{p.path}</code>
              </li>
            ))}
            {status === "streaming" && (
              <li className="patch patch-pending">
                <code>…</code>
              </li>
            )}
          </ol>
        </section>
      </main>

      <footer className="app-footer">
        <span className="muted small">
          Built with{" "}
          <a href="https://github.com/vercel-labs/json-render">json-render</a>{" "}
          · React · Vite · pnpm
        </span>
      </footer>
    </div>
  );
}
