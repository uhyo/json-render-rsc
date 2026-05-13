import { Children, type ReactNode } from "react";
import { defineRegistry } from "@json-render/react";
import { catalog } from "./catalog";

// The runtime passes the full FlatElement on every component render, but the
// typed ComponentContext doesn't surface it. We narrow it here so containers
// can compare declared vs. rendered children to decide how many skeletons to
// emit while streaming.
type WithElement = {
  element: { children?: readonly string[] | null };
};

function declaredChildCount(ctx: unknown): number {
  const el = (ctx as WithElement).element;
  return el?.children?.length ?? 0;
}

function missingChildCount(children: ReactNode, declared: number): number {
  const rendered = Children.toArray(children).length;
  return Math.max(0, declared - rendered);
}

function SkeletonLine({ width = "100%" }: { width?: string }) {
  return <div className="skeleton skeleton-line" style={{ width }} />;
}

function SkeletonBlock() {
  return (
    <div className="skeleton-block">
      <SkeletonLine width="40%" />
      <SkeletonLine width="90%" />
      <SkeletonLine width="75%" />
    </div>
  );
}

export const { registry } = defineRegistry(catalog, {
  components: {
    Stack: (ctx) => {
      const { props, children, loading } = ctx;
      const gap = props.gap ?? "md";
      const direction = props.direction ?? "column";
      const missing = loading
        ? missingChildCount(children, declaredChildCount(ctx))
        : 0;
      // For row stacks we don't reserve a vertical envelope — they're usually
      // a strip of badges/metrics and the height is dominated by their natural
      // size, not by how many haven't streamed yet.
      const reserveEnvelope = loading && direction === "column";
      return (
        <div
          className={`stack stack-${direction} stack-gap-${gap}${
            reserveEnvelope ? " stack-loading" : ""
          }`}
        >
          {children}
          {Array.from({ length: missing }).map((_, i) => (
            <SkeletonBlock key={`sk-${i}`} />
          ))}
          {reserveEnvelope && (
            <div className="skeleton skeleton-fill" aria-hidden />
          )}
        </div>
      );
    },

    Card: (ctx) => {
      const { props, children, loading } = ctx;
      // While the stream is in flight we (a) render one skeleton per
      // declared-but-missing child to show structure, and (b) anchor the card
      // body to a min-height so it can't bounce as nested containers stream
      // in and unfurl their own skeletons. A flex-grow "fill" skeleton at the
      // end absorbs the difference between real content height and that
      // envelope, so the card stays the same size whether 0% or 99% of its
      // children have arrived. When loading ends, the min-height transitions
      // away smoothly.
      const missing = loading
        ? missingChildCount(children, declaredChildCount(ctx))
        : 0;
      return (
        <section className={`card card-accent-${props.accent ?? "blue"}`}>
          {props.title ? (
            <header className="card-title">{props.title}</header>
          ) : null}
          <div className={`card-body${loading ? " card-body-loading" : ""}`}>
            {children}
            {Array.from({ length: missing }).map((_, i) => (
              <SkeletonBlock key={`sk-${i}`} />
            ))}
            {loading && (
              <div className="skeleton skeleton-fill" aria-hidden />
            )}
          </div>
        </section>
      );
    },

    Heading: ({ props }) => {
      const Tag = (props.level ?? "h2") as "h1" | "h2" | "h3";
      return <Tag className={`heading heading-${Tag}`}>{props.text}</Tag>;
    },

    Text: ({ props }) => (
      <p className={`text${props.muted ? " text-muted" : ""}`}>
        {props.content}
      </p>
    ),

    Badge: ({ props }) => (
      <span className={`badge badge-${props.tone ?? "neutral"}`}>
        {props.label}
      </span>
    ),

    List: ({ props }) => {
      const Tag = props.ordered ? "ol" : "ul";
      return (
        <Tag className="list">
          {props.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </Tag>
      );
    },

    Metric: ({ props }) => {
      const arrow =
        props.trend === "up" ? "↑" : props.trend === "down" ? "↓" : "→";
      return (
        <div className="metric">
          <div className="metric-label">{props.label}</div>
          <div className="metric-value">
            <span>{props.value}</span>
            {props.trend ? (
              <span className={`metric-trend metric-trend-${props.trend}`}>
                {arrow}
              </span>
            ) : null}
          </div>
        </div>
      );
    },
  },
});
