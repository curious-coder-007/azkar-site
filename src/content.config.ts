import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { file } from 'astro/loaders';

const designs = defineCollection({
  loader: file('src/data/designs.json'),
  schema: z.object({
    title: z.string(),
    pageTitle: z.string().optional(),
    dirPath: z.string(),
    thumbnail: z.string(),
    thumbnailALT: z.string(),
    images: z.array(z.string()),
    imageHighQualityURL: z.string(),
    tags: z.array(z.string())
  })
});

const block = z.object({
  title: z.string(),
  qoute: z.string(),
  highlighted: z.string(),
  qouteSource: z.string(),
  imgURL: z.string(),
  imgALT: z.string(),
  imageHighQualityURL: z.string().optional()
});

const articles = defineCollection({
  loader: file('src/data/articles.json'),
  schema: z.object({
    url: z.string(),
    thumbnail: z.string(),
    thumbnailALT: z.string(),
    cardTitle: z.string(),
    tags: z.array(z.string()),
    plain: z.boolean(),
    blocks: z.array(block),
    page: z.object({
      title: z.string(),
      description: z.string(),
      keywords: z.string(),
      author: z.string(),
      ogTitle: z.string(),
      ogImage: z.string(),
      ogImageAlt: z.string(),
      ogImageWidth: z.string(),
      ogImageHeight: z.string(),
      heading: z.string(),
      ld: z.record(z.string(), z.any()),
      headerExtra: z.object({ text: z.string(), linkText: z.string(), href: z.string() }).optional()
    })
  })
});

export const collections = { designs, articles };
