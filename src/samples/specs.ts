import type { Spec } from "@json-render/core";

export interface Sample {
  id: string;
  name: string;
  description: string;
  spec: Spec;
}

const recipe: Spec = {
  root: "card",
  elements: {
    card: {
      type: "Card",
      props: { title: "Miso Carbonara", accent: "amber" },
      children: ["intro", "stack"],
    },
    intro: {
      type: "Text",
      props: {
        content:
          "A weeknight pasta that swaps pancetta and pecorino for miso paste and parmesan.",
        muted: true,
      },
      children: [],
    },
    stack: {
      type: "Stack",
      props: { gap: "md", direction: "column" },
      children: ["ingredients-h", "ingredients", "steps-h", "steps"],
    },
    "ingredients-h": {
      type: "Heading",
      props: { text: "Ingredients", level: "h3" },
      children: [],
    },
    ingredients: {
      type: "List",
      props: {
        ordered: false,
        items: [
          "200 g spaghetti",
          "2 large eggs + 1 yolk",
          "30 g grated parmesan",
          "1 tbsp white miso",
          "Black pepper, lots",
        ],
      },
      children: [],
    },
    "steps-h": {
      type: "Heading",
      props: { text: "Method", level: "h3" },
      children: [],
    },
    steps: {
      type: "List",
      props: {
        ordered: true,
        items: [
          "Boil pasta in well-salted water until just shy of al dente.",
          "Whisk eggs, miso, parmesan, and pepper in a heatproof bowl.",
          "Toss hot pasta into the bowl off-heat, splash in pasta water, stir until silky.",
          "Plate, top with more parmesan and a crack of pepper.",
        ],
      },
      children: [],
    },
  },
};

const dashboard: Spec = {
  root: "wrapper",
  elements: {
    wrapper: {
      type: "Stack",
      props: { gap: "lg", direction: "column" },
      children: ["heading", "metrics-row", "details"],
    },
    heading: {
      type: "Heading",
      props: { text: "Production health · last 24h", level: "h2" },
      children: [],
    },
    "metrics-row": {
      type: "Stack",
      props: { gap: "md", direction: "row" },
      children: ["m-uptime", "m-latency", "m-errors", "m-deploys"],
    },
    "m-uptime": {
      type: "Metric",
      props: { label: "Uptime", value: "99.982%", trend: "up" },
      children: [],
    },
    "m-latency": {
      type: "Metric",
      props: { label: "p95 latency", value: "143 ms", trend: "down" },
      children: [],
    },
    "m-errors": {
      type: "Metric",
      props: { label: "Errors", value: "12", trend: "down" },
      children: [],
    },
    "m-deploys": {
      type: "Metric",
      props: { label: "Deploys", value: "7", trend: "flat" },
      children: [],
    },
    details: {
      type: "Card",
      props: { title: "Recent incidents", accent: "rose" },
      children: ["incident-text", "incident-list", "tag-row"],
    },
    "incident-text": {
      type: "Text",
      props: {
        content: "Two minor incidents resolved in the last 24h.",
        muted: true,
      },
      children: [],
    },
    "incident-list": {
      type: "List",
      props: {
        ordered: false,
        items: [
          "06:12 — Image CDN cache miss spike, mitigated by purge.",
          "14:48 — Auth service degraded for 4m, rolled back deploy #4521.",
        ],
      },
      children: [],
    },
    "tag-row": {
      type: "Stack",
      props: { gap: "sm", direction: "row" },
      children: ["tag-1", "tag-2", "tag-3"],
    },
    "tag-1": {
      type: "Badge",
      props: { label: "P2", tone: "warning" },
      children: [],
    },
    "tag-2": {
      type: "Badge",
      props: { label: "resolved", tone: "success" },
      children: [],
    },
    "tag-3": {
      type: "Badge",
      props: { label: "post-mortem pending", tone: "neutral" },
      children: [],
    },
  },
};

const profile: Spec = {
  root: "card",
  elements: {
    card: {
      type: "Card",
      props: { title: "Cosmic Latte", accent: "green" },
      children: ["intro", "facts-h", "facts", "tags"],
    },
    intro: {
      type: "Text",
      props: {
        content:
          "The average color of the universe, derived from a 2002 survey of more than 200,000 galaxies.",
      },
      children: [],
    },
    "facts-h": {
      type: "Heading",
      props: { text: "Quick facts", level: "h3" },
      children: [],
    },
    facts: {
      type: "List",
      props: {
        ordered: false,
        items: [
          "Hex value: #FFF8E7",
          "Discovered by: Karl Glazebrook & Ivan Baldry",
          "Survey: 2dF Galaxy Redshift Survey",
        ],
      },
      children: [],
    },
    tags: {
      type: "Stack",
      props: { gap: "sm", direction: "row" },
      children: ["t1", "t2", "t3"],
    },
    t1: {
      type: "Badge",
      props: { label: "astronomy", tone: "neutral" },
      children: [],
    },
    t2: {
      type: "Badge",
      props: { label: "color", tone: "success" },
      children: [],
    },
    t3: {
      type: "Badge",
      props: { label: "trivia", tone: "warning" },
      children: [],
    },
  },
};

export const samples: Sample[] = [
  {
    id: "recipe",
    name: "Recipe",
    description: "A simple recipe card with ingredients and steps.",
    spec: recipe,
  },
  {
    id: "dashboard",
    name: "Dashboard",
    description: "A small ops dashboard with metrics and an incident card.",
    spec: dashboard,
  },
  {
    id: "profile",
    name: "Trivia card",
    description: "A profile card about the average color of the universe.",
    spec: profile,
  },
];
