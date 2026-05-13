import {
  Suspense,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import type { Spec } from "@json-render/core";
import type { ComponentRegistry } from "@json-render/react";

/**
 * Custom Suspense-based renderer for json-render specs.
 *
 * Differs from @json-render/react's <Renderer /> in one way: when an element
 * referenced by `children` hasn't streamed in yet, this renderer throws a
 * never-resolving Promise instead of returning `null`. React's Suspense
 * machinery then takes over — each parent component decides where to put a
 * <Suspense> boundary and what skeleton to show, instead of every component
 * receiving a `loading` flag and counting missing children by hand.
 *
 * The throw is "never-resolves" because React doesn't drive un-suspending
 * here: the parent App re-renders whenever a new patch lands (new spec
 * reference), which causes RenderElement to re-evaluate from scratch and
 * find the now-present element.
 */

const NEVER_RESOLVES: Promise<never> = new Promise<never>(() => {
  // intentionally never resolves
});

/**
 * Streaming flag broadcast to descendants. Components can read this via
 * useStreaming() to apply visual treatments that depend on whether the spec
 * is still in flight overall (e.g. a min-height envelope to keep card height
 * stable as nested containers stream in).
 */
const StreamingContext = createContext(false);

export function useStreaming(): boolean {
  return useContext(StreamingContext);
}

interface RenderRootProps {
  spec: Spec;
  registry: ComponentRegistry;
  loading?: boolean;
  /** Fallback rendered when the root element itself hasn't streamed yet. */
  rootFallback?: ReactNode;
}

export function RenderRoot({
  spec,
  registry,
  loading = false,
  rootFallback = null,
}: RenderRootProps): ReactNode {
  return (
    <StreamingContext.Provider value={loading}>
      <Suspense fallback={rootFallback}>
        <RenderElement spec={spec} elementKey={spec.root} registry={registry} />
      </Suspense>
    </StreamingContext.Provider>
  );
}

interface RenderElementProps {
  spec: Spec;
  elementKey: string;
  registry: ComponentRegistry;
}

/**
 * Renders a single element by key. Suspends if the element isn't in the
 * spec yet. Children are produced as <RenderElement>s but NOT wrapped in
 * <Suspense> here — placement of Suspense boundaries (and the per-child
 * skeleton fallback) is the parent component's responsibility, which is the
 * whole point of this design.
 */
export function RenderElement({
  spec,
  elementKey,
  registry,
}: RenderElementProps): ReactNode {
  // spec.elements itself may not exist yet during the very first patches
  // (e.g. only `/root` has streamed in). Optional chain so we suspend in
  // that case instead of crashing.
  const element = spec.elements?.[elementKey];
  if (!element) {
    throw NEVER_RESOLVES;
  }

  const Component = registry[element.type];
  if (!Component) {
    return (
      <div className="placeholder">Unknown component: {element.type}</div>
    );
  }

  const childIds = Array.isArray(element.children) ? element.children : [];
  const children = childIds.map((id) => (
    <RenderElement key={id} spec={spec} elementKey={id} registry={registry} />
  ));

  return (
    <Component
      element={element}
      emit={noop}
      on={noopOn}
      loading={false}
    >
      {children}
    </Component>
  );
}

const noop = (): void => {};
const noopOn = () => ({
  emit: noop,
  shouldPreventDefault: false,
  bound: false,
});
