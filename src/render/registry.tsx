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
      return (
        <div className={`stack stack-${direction} stack-gap-${gap}`}>
          {children}
          {Array.from({ length: missing }).map((_, i) => (
            <SkeletonBlock key={`sk-${i}`} />
          ))}
        </div>
      );
    },

    Card: (ctx) => {
      const { props, children, loading } = ctx;
      const missing = loading
        ? missingChildCount(children, declaredChildCount(ctx))
        : 0;
      return (
        <section className={`card card-accent-${props.accent ?? "blue"}`}>
          {props.title ? (
            <header className="card-title">{props.title}</header>
          ) : null}
          <div className="card-body">
            {children}
            {Array.from({ length: missing }).map((_, i) => (
              <SkeletonBlock key={`sk-${i}`} />
            ))}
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
