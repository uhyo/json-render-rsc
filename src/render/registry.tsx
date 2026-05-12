import { defineRegistry } from "@json-render/react";
import { catalog } from "./catalog";

export const { registry } = defineRegistry(catalog, {
  components: {
    Stack: ({ props, children }) => {
      const gap = props.gap ?? "md";
      const direction = props.direction ?? "column";
      return (
        <div
          className={`stack stack-${direction} stack-gap-${gap}`}
        >
          {children}
        </div>
      );
    },

    Card: ({ props, children }) => (
      <section className={`card card-accent-${props.accent ?? "blue"}`}>
        {props.title ? <header className="card-title">{props.title}</header> : null}
        <div className="card-body">{children}</div>
      </section>
    ),

    Heading: ({ props }) => {
      const Tag = (props.level ?? "h2") as "h1" | "h2" | "h3";
      return <Tag className={`heading heading-${Tag}`}>{props.text}</Tag>;
    },

    Text: ({ props }) => (
      <p className={`text${props.muted ? " text-muted" : ""}`}>{props.content}</p>
    ),

    Badge: ({ props }) => (
      <span className={`badge badge-${props.tone ?? "neutral"}`}>{props.label}</span>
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
