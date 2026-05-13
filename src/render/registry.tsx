import { Children, Suspense, type ReactNode } from "react";
import { defineRegistry } from "@json-render/react";
import { catalog } from "./catalog";
import { useStreaming } from "./render-root";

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

/**
 * Wrap each child in its own <Suspense> boundary so a single missing child
 * shows a skeleton at *its* position, instead of suspending the whole
 * container. Container components delegate to this helper.
 */
function suspendedChildren(children: ReactNode): ReactNode[] {
  return Children.toArray(children).map((child, i) => (
    <Suspense key={i} fallback={<SkeletonBlock />}>
      {child}
    </Suspense>
  ));
}

export const { registry } = defineRegistry(catalog, {
  components: {
    Stack: ({ props, children }) => {
      const gap = props.gap ?? "md";
      const direction = props.direction ?? "column";
      const streaming = useStreaming();
      // Only column stacks bother reserving a vertical envelope — row stacks
      // are strips of badges/metrics whose height is dominated by their
      // natural size, not by what hasn't streamed yet.
      const reserveEnvelope = streaming && direction === "column";
      return (
        <div
          className={`stack stack-${direction} stack-gap-${gap}${
            reserveEnvelope ? " stack-loading" : ""
          }`}
        >
          {suspendedChildren(children)}
        </div>
      );
    },

    Card: ({ props, children }) => {
      const streaming = useStreaming();
      return (
        <section className={`card card-accent-${props.accent ?? "blue"}`}>
          {props.title ? (
            <header className="card-title">{props.title}</header>
          ) : null}
          <div className={`card-body${streaming ? " card-body-loading" : ""}`}>
            {suspendedChildren(children)}
            {streaming && <div className="skeleton skeleton-fill" aria-hidden />}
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
