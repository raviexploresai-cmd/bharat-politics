import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const day = z.string().regex(/^\d{4}(-\d\d(-\d\d)?)?$/, 'use YYYY, YYYY-MM or YYYY-MM-DD');
const ids = z.array(z.string()).default([]);

/** Fields every article carries. `verified` is the date the text was last checked against its sources. */
const base = {
  title: z.string().min(2),
  summary: z.string().min(20).max(420),
  verified: day,
  image: z.string().optional(),
  aliases: ids,
  people: ids,
  parties: ids,
  units: ids,
  related: ids,
  further: ids,
  order: z.number().default(100),
};
const md = (dir: string) => glob({ pattern: '**/*.md', base: `./src/content/${dir}` });

export const collections = {
  history: defineCollection({ loader: md('history'), schema: z.object({ ...base, kind: z.enum(['era', 'event']), start: day, end: day.optional(), era: z.string(), turning: z.boolean().default(false) }) }),
  states: defineCollection({ loader: md('states'), schema: z.object({ ...base, facts: z.record(z.string(), z.string()).default({}) }) }),
  parties: defineCollection({
    loader: md('parties'),
    schema: z.object({
      ...base, founded: day, ended: day.optional(), founders: ids, leaders: ids, headquarters: z.string().optional(), symbol: z.string().optional(), eci: z.string().optional(), alliances: z.string().optional(),
      status: z.enum(['national', 'state', 'registered', 'dissolved', 'merged']), family: z.string(),
    }),
  }),
  people: defineCollection({ loader: md('people'), schema: z.object({ ...base, roles: z.string().optional(), known: ids }) }),
  constitution: defineCollection({ loader: md('constitution'), schema: z.object({ ...base, articles: z.array(z.coerce.string()).default([]), group: z.string() }) }),
  parliament: defineCollection({ loader: md('parliament'), schema: z.object({ ...base, group: z.string().default('Parliament') }) }),
  cases: defineCollection({
    loader: md('cases'),
    schema: z.object({ ...base, decided: day, citation: z.string(), court: z.string().default('Supreme Court of India'), bench: z.string(), split: z.string().optional(), articles: z.array(z.coerce.string()).default([]), topic: z.string(), judgment: z.string().url().optional(), standing: z.string() }),
  }),
  policies: defineCollection({
    loader: md('policies'),
    schema: z.object({ ...base, category: z.string(), government: z.string(), announced: day.optional(), enacted: day.optional(), inForce: day.optional(), ended: day.optional(), ministry: z.string().optional(), law: z.string().optional(), status: z.string() }),
  }),
  movements: defineCollection({ loader: md('movements'), schema: z.object({ ...base, type: z.string(), start: day, end: day.optional(), region: z.string() }) }),
  ideologies: defineCollection({ loader: md('ideologies'), schema: z.object({ ...base }) }),
  'centre-state': defineCollection({ loader: md('centre-state'), schema: z.object({ ...base, articles: z.array(z.coerce.string()).default([]) }) }),
  contemporary: defineCollection({ loader: md('contemporary'), schema: z.object({ ...base, eventDate: day, published: day, topic: z.string(), status: z.string() }) }),
  /** What happened at one State election: src/content/state-elections/<unit>/<key>.md. The page takes its title and figures from the results. */
  'state-elections': defineCollection({ loader: md('state-elections'), schema: z.object({ title: base.title, verified: day }) }),
  elections: defineCollection({ loader: md('elections'), schema: z.object({ ...base, year: z.number(), polled: z.string(), counted: z.string().optional() }) }),
  documents: defineCollection({ loader: md('documents'), schema: z.object({ ...base, date: day, type: z.string(), holder: z.string(), url: z.string().url() }) }),
};
