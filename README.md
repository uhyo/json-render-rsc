# json-render streaming example

A small Vite + React app that demonstrates the core value of
[`@json-render/core`][jr] + [`@json-render/react`][jr]: an LLM (or anything
LLM-shaped) emits a stream of JSON patches, and the UI fills in incrementally
as those patches arrive — no full reload, no flash of blank, no waiting for
the whole response.

This example **does not call an LLM**. It ships a small set of pre-baked
sample specs and a Vite middleware that walks each spec into a sequence of
RFC 6902 `add` patches, then emits them line-by-line over an NDJSON stream
with a configurable per-line delay. From the client's point of view this is
indistinguishable from a real model that's streaming a constrained-JSON
response, so the same code paths exercise on the client.

[jr]: https://github.com/vercel-labs/json-render

## Run

```bash
pnpm install
pnpm dev
```

Then open the printed URL (Vite picks 5173 or the next free port).

Other scripts:

- `pnpm typecheck` — `tsc --noEmit`
- `pnpm build` — production build to `dist/`
- `pnpm preview` — preview the production build

## What's in the box

```
src/
  main.tsx                      # React entry
  styles.css                    # All app + component styles (no Tailwind)
  client/
    App.tsx                     # Picker, render pane, patch log
    use-streaming-spec.ts       # Hook that feeds the stream into the compiler
  render/
    catalog.ts                  # Zod-based json-render catalog
    registry.tsx                # React implementations of the catalog
  samples/
    specs.ts                    # Three demo specs (recipe, dashboard, trivia)
  server/
    streaming-spec-plugin.ts    # Vite plugin that streams NDJSON patches
```

The two pieces that actually use json-render are `render/catalog.ts` (defines
the components AI/JSON is allowed to use) and `client/use-streaming-spec.ts`
(consumes the stream).

## How the streaming actually works

```
                 ┌──────────────────────┐
   GET /api/spec │  Vite dev middleware │
   ?id=recipe    │  specToPatches(spec) │
  ───────────▶   │   ↓                  │
                 │   for each patch:    │
                 │     write JSON + \n  │
                 │     await delay      │
                 └──────────────────────┘
                            │   NDJSON, one patch per line
                            ▼
                 ┌──────────────────────────────────┐
                 │  createSpecStreamCompiler<Spec>  │
                 │  push(chunk) → { result,         │
                 │                  newPatches }    │
                 └──────────────────────────────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │  <Renderer spec=…/>  │  ← React reconciles new
                 └──────────────────────┘    elements as they appear
```

A single patch looks like:

```json
{"op":"add","path":"/elements/card","value":{"type":"Card","props":{"title":"…"},"children":["intro","stack"]}}
```

`createSpecStreamCompiler` from `@json-render/core` keeps a running `Spec`
object internally, applies each patch to it, and hands you back the new state
plus any patches that landed since the last `push`. The hook re-creates the
top-level Spec reference on every batch so React picks it up.

The sample picker lets you swap specs and replay the stream; the slider on
the right of the tab bar adjusts the artificial per-patch delay so you can
watch the UI build up at any speed.

## Extending it

- **Add a component** — add an entry to `src/render/catalog.ts` (with a Zod
  prop schema) and a matching React renderer in
  `src/render/registry.tsx`. Reference it from any sample spec by `type`.
- **Add a sample** — append a new entry to `samples` in
  `src/samples/specs.ts`. The spec is a `Spec` from `@json-render/core` —
  a `root` element id plus an `elements` map.
- **Plug in a real LLM** — replace `streaming-spec-plugin.ts` with a route
  that calls your model (e.g. with the AI SDK's structured output or the
  catalog's generated prompt via `catalog.prompt()`) and pipe the model's
  patch stream through to the response. The client doesn't need to change.
