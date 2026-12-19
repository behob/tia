import { z } from 'astro/zod';

const imagePath = z.string().regex(/^\/(?:assets\/img\/[a-zA-Z0-9_/-]+|api\/blog-media\/[a-z0-9-]+)\.webp$/);
export const blogSchema = z.object({
  title: z.string().min(1),
  excerpt: z.string().min(1),
  date: z.iso.date(),
  updatedDate: z.iso.date().optional(),
  status: z.enum(['draft', 'published']).default('published'),
  category: z.string().min(1),
  image: imagePath,
  featured: z.boolean().optional(),
  order: z.number().int().nonnegative(),
  author: z.string().min(1),
  wideImage: imagePath.optional(),
  sidebarImage: imagePath.optional(),
  detailImage: imagePath.optional(),
  intro: z.string().min(1),
  sections: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })),
  gallery: z.array(imagePath),
  quote: z.object({ text: z.string().min(1), author: z.string().min(1) }).optional(),
  conclusion: z.object({ title: z.string().min(1), text: z.string().min(1) }).optional(),
  recommendations: z.enum(['auto', 'manual', 'off']).optional(),
  picks: z
    .array(z.string().regex(/^[a-z0-9-]{1,80}$/))
    .max(4)
    .optional(),
  tags: z.array(z.string().min(1)),
  aliases: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).default([]),
  comments: z
    .array(
      z.object({
        author: z.string().min(1),
        image: imagePath,
        date: z.string().min(1),
        text: z.string().min(1),
      }),
    )
    .default([]),
});
