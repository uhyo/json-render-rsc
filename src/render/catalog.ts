import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { z } from "zod";

export const catalog = defineCatalog(schema, {
  components: {
    Stack: {
      props: z.object({
        gap: z.enum(["sm", "md", "lg"]).nullable(),
        direction: z.enum(["row", "column"]).nullable(),
      }),
      slots: ["default"],
      description:
        "Flex container that lays out children either vertically (column) or horizontally (row).",
    },

    Card: {
      props: z.object({
        title: z.string().nullable(),
        accent: z.enum(["blue", "green", "amber", "rose"]).nullable(),
      }),
      slots: ["default"],
      description: "Card container with optional title and a colored accent.",
    },

    Heading: {
      props: z.object({
        text: z.string(),
        level: z.enum(["h1", "h2", "h3"]).nullable(),
      }),
      description: "Heading text.",
    },

    Text: {
      props: z.object({
        content: z.string(),
        muted: z.boolean().nullable(),
      }),
      description: "Paragraph of text.",
    },

    Badge: {
      props: z.object({
        label: z.string(),
        tone: z.enum(["neutral", "success", "warning", "danger"]).nullable(),
      }),
      description: "Small inline tag/badge.",
    },

    List: {
      props: z.object({
        items: z.array(z.string()),
        ordered: z.boolean().nullable(),
      }),
      description: "Bulleted or numbered list of plain strings.",
    },

    Metric: {
      props: z.object({
        label: z.string(),
        value: z.string(),
        trend: z.enum(["up", "down", "flat"]).nullable(),
      }),
      description: "Single key/value metric with optional trend arrow.",
    },
  },

  actions: {},
});

export type AppCatalog = typeof catalog;
