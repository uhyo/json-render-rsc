# json-render streaming example

A small Vite + React app that demonstrates the core value of
[`@json-render/core`][jr]: an LLM (or anything LLM-shaped) emits a stream of
JSON patches, and the UI fills in incrementally as those patches arrive — no
full reload, no flash of blank, no waiting for the whole response.

It also demonstrates a **custom Suspense-based renderer** that sits on top of
json-render's catalog/registry: when a child element hasn't streamed in yet,
the renderer suspends, and the parent component shows a skeleton via
`<Suspense fallback={…}>`. We deliberately do **not** use
`@json-render/react`'s built-in `<Renderer />` here — see *Why a custom
renderer?* below.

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
    render-root.tsx             # Suspense-based custom renderer
  samples/
    specs.ts                    # Three demo specs (recipe, dashboard, trivia)
  server/
    streaming-spec-plugin.ts    # Vite plugin that streams NDJSON patches
```

What we use from json-render:

- `@json-render/core` — the `Spec` wire format, `JsonPatch` types, and
  `createSpecStreamCompiler` (turns an NDJSON patch stream into a live `Spec`).
- `@json-render/react` — only the type-safe authoring primitives:
  `defineCatalog`, `defineRegistry`, the `schema` re-export, and the
  `ComponentRegistry` type. We do **not** use `<Renderer />` or
  `<JSONUIProvider />`; rendering is our own thing in `render-root.tsx`.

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
                 │  <RenderRoot spec=…/>│  ← throws on missing children;
                 └──────────────────────┘    React Suspense fills in the gaps
```

A single patch looks like:

```json
{"op":"add","path":"/elements/card","value":{"type":"Card","props":{"title":"…"},"children":["intro","stack"]}}
```

`createSpecStreamCompiler` from `@json-render/core` keeps a running `Spec`
object internally, applies each patch to it, and hands you back the new state
plus any patches that landed since the last `push`. The hook re-creates the
top-level `Spec` reference on every batch so React picks it up.

The sample picker lets you swap specs and replay the stream; the slider on
the right of the tab bar adjusts the artificial per-patch delay so you can
watch the UI build up at any speed.

## Why a custom renderer?

json-render's built-in `<Renderer />` handles in-flight streams by returning
`null` for any child element that isn't in the spec yet and forwarding a
`loading` flag to every component. That works, but it means each container
component has to opt into showing a skeleton — counting declared vs.
rendered children, branching on `loading`, etc.

We wanted the Suspense version of that contract instead:

> Missing children **suspend**. Parent components wrap each child in
> `<Suspense fallback={<Skeleton />}>` and React handles the rest.

So `src/render/render-root.tsx` is a ~100-line replacement for `<Renderer />`:

```tsx
// render-root.tsx (paraphrased)
const NEVER_RESOLVES = new Promise<never>(() => {});

function RenderElement({ spec, elementKey, registry }) {
  const element = spec.elements?.[elementKey];
  if (!element) throw NEVER_RESOLVES;          // ← suspend

  const Component = registry[element.type];
  const childIds = element.children ?? [];
  return (
    <Component element={element} emit={noop} on={noopOn} loading={false}>
      {childIds.map((id) => (
        <RenderElement key={id} spec={spec} elementKey={id} registry={registry} />
      ))}
    </Component>
  );
}
```

A container component then just wraps each child:

```tsx
// registry.tsx — Stack
Stack: ({ props, children }) => (
  <div className={`stack stack-${direction}`}>
    {Children.toArray(children).map((child, i) => (
      <Suspense key={i} fallback={<SkeletonBlock />}>
        {child}
      </Suspense>
    ))}
  </div>
)
```

When a new patch arrives, `App` updates `spec` state → `RenderRoot`
re-renders with the new spec → previously-suspended `RenderElement`s
re-evaluate, find their element, and render → React exits the fallback. The
never-resolving Promise is fine because React doesn't drive un-suspending
here — parent re-renders do.

A couple of practical notes:

- **Per-child Suspense matters.** Wrap all children in one boundary and any
  missing child suspends the entire container as a single skeleton. Wrap
  each child individually and only that slot shows a skeleton; siblings that
  *have* streamed render normally. `Stack` shows this pattern unwrapped;
  `Card` uses a `suspendedChildren()` helper that does the same thing.
- **Height stability.** Skeletons are a fixed size; real children aren't, so
  a card can still bounce as nested containers stream in. `RenderRoot`
  exposes a `useStreaming()` context flag; `Card` and column `Stack` use it
  to engage a `min-height` envelope while the stream is in flight, and to
  release it (with a CSS transition) once it ends.
- **What we gave up.** This custom renderer doesn't implement json-render's
  state model, two-way bindings (`$bindState`), visibility conditions,
  actions, or dynamic prop expressions. For this demo none of that is in
  use; if you needed them you'd either re-implement them here or go back to
  `<Renderer />` and lose the Suspense ergonomics.

## Extending it

- **Add a component** — add an entry to `src/render/catalog.ts` (with a Zod
  prop schema) and a matching React renderer in
  `src/render/registry.tsx`. Reference it from any sample spec by `type`.
  Container components: wrap each child in `<Suspense fallback={…}>` (see
  `Stack` for the inline pattern or use the `suspendedChildren()` helper).
- **Add a sample** — append a new entry to `samples` in
  `src/samples/specs.ts`. The spec is a `Spec` from `@json-render/core` —
  a `root` element id plus an `elements` map.
- **Plug in a real LLM** — replace `streaming-spec-plugin.ts` with a route
  that calls your model (e.g. with the AI SDK's structured output or the
  catalog's generated prompt via `catalog.prompt()`) and pipe the model's
  patch stream through to the response. The client doesn't need to change.
