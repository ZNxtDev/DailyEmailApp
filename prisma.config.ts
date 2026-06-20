import { defineConfig, env } from 'prisma/config'

// Prisma 7 config. Env is injected by the npm scripts via dotenv-cli (`-e .env.local`),
// so `env()` reads from process.env. Migrations use the DIRECT (non-pooled) connection.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DIRECT_URL'),
  },
})
