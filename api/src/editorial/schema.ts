import {z} from 'zod';
const id = z.string().uuid();
const point = z.object({
  x: z.number().finite().min(0).max(2400),
  y: z.number().finite().min(0).max(1600),
});
export const mapSchema = z
  .object({
    id,
    revision: z.number().int().min(0),
    title: z.string().trim().min(1).max(150),
    root: id,
    nodes: z
      .array(
        point.extend({
          id,
          title: z.string().trim().min(1).max(150),
          notes: z.string().max(12000),
          color: z.enum(["blue", "coffee", "green", "rose"]),
          article: id.optional(),
          social: id.optional(),
        }),
      )
      .min(1)
      .max(150),
    edges: z
      .array(z.object({ id, from: id, to: id, label: z.string().max(100) }))
      .max(400),
    strokes: z
      .array(z.object({ id, points: z.array(point).min(2).max(3000) }))
      .max(100),
  })
  .superRefine((m, ctx) => {
    const ids = new Set(m.nodes.map((n) => n.id));
    if (
      ids.size !== m.nodes.length ||
      !ids.has(m.root) ||
      m.edges.some(
        (e) => !ids.has(e.from) || !ids.has(e.to) || e.from === e.to,
      ) ||
      new Set(m.edges.map((e) => e.id)).size !== m.edges.length
    )
      ctx.addIssue({
        code: "custom",
        message: "Revisa las ideas y sus conexiones.",
      });
  });
