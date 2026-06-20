import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DATABASE_URL is not set. Run via: npm run db:seed')
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })

type SeedSource = { name: string; feedUrl: string; homepageUrl?: string }
type SeedTopic = { slug: string; name: string; description: string; sources: SeedSource[] }

const catalog: SeedTopic[] = [
  {
    slug: 'technology',
    name: 'Technology',
    description: 'Industry news, gadgets, and the companies shaping tech.',
    sources: [
      { name: 'The Verge', feedUrl: 'https://www.theverge.com/rss/index.xml', homepageUrl: 'https://www.theverge.com' },
      { name: 'Ars Technica', feedUrl: 'https://feeds.arstechnica.com/arstechnica/index', homepageUrl: 'https://arstechnica.com' },
    ],
  },
  {
    slug: 'web-development',
    name: 'Web Development',
    description: 'Front-end, back-end, and everything in between.',
    sources: [
      { name: 'CSS-Tricks', feedUrl: 'https://css-tricks.com/feed/', homepageUrl: 'https://css-tricks.com' },
      { name: 'Smashing Magazine', feedUrl: 'https://www.smashingmagazine.com/feed/', homepageUrl: 'https://www.smashingmagazine.com' },
    ],
  },
  {
    slug: 'ai',
    name: 'Artificial Intelligence',
    description: 'Research, products, and applications of AI/ML.',
    sources: [
      { name: 'MIT Technology Review', feedUrl: 'https://www.technologyreview.com/feed/', homepageUrl: 'https://www.technologyreview.com' },
      { name: 'Google AI Blog', feedUrl: 'https://blog.google/technology/ai/rss/', homepageUrl: 'https://blog.google/technology/ai/' },
    ],
  },
  {
    slug: 'business',
    name: 'Business & Startups',
    description: 'Strategy, leadership, and the startup ecosystem.',
    sources: [
      { name: 'Harvard Business Review', feedUrl: 'https://feeds.hbr.org/harvardbusiness', homepageUrl: 'https://hbr.org' },
    ],
  },
  {
    slug: 'design',
    name: 'Design & UX',
    description: 'Product design, UX research, and visual craft.',
    sources: [
      { name: 'Nielsen Norman Group', feedUrl: 'https://www.nngroup.com/feed/rss/', homepageUrl: 'https://www.nngroup.com' },
    ],
  },
]

async function main() {
  for (const topic of catalog) {
    const t = await prisma.topic.upsert({
      where: { slug: topic.slug },
      update: { name: topic.name, description: topic.description },
      create: { slug: topic.slug, name: topic.name, description: topic.description },
    })

    for (const source of topic.sources) {
      await prisma.source.upsert({
        where: { topicId_feedUrl: { topicId: t.id, feedUrl: source.feedUrl } },
        update: { name: source.name, homepageUrl: source.homepageUrl ?? null, active: true },
        create: {
          topicId: t.id,
          name: source.name,
          feedUrl: source.feedUrl,
          homepageUrl: source.homepageUrl ?? null,
        },
      })
    }
  }

  const topics = await prisma.topic.count()
  const sources = await prisma.source.count()
  console.log(`Seed complete: ${topics} topics, ${sources} sources.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
