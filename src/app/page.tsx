import Link from 'next/link'
import { Button } from '@/components/ui/button'

const features = [
  {
    title: 'Build your profile',
    desc: 'Pick topics and trusted sources, set your timezone and the hour you want your digest.',
  },
  {
    title: 'We curate daily',
    desc: 'Each day we gather the latest items from your sources and assemble one clean roundup.',
  },
  {
    title: 'One email, no noise',
    desc: 'Skip the endless scroll. Get exactly what you care about, delivered on your schedule.',
  },
]

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <span className="text-lg font-semibold tracking-tight">
            Profile<span className="text-primary">Email</span>
          </span>
          <nav className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm">Get started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:py-28">
          <span className="inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            Your curated daily digest
          </span>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
            Everything you follow,
            <br />
            <span className="text-primary">in one daily email.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            ProfileEmail turns the sources you trust into a single, personalized digest — delivered
            on your schedule, so you stay informed without the doomscroll.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link href="/sign-up">
              <Button size="lg">Get started free</Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg">
                Sign in
              </Button>
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-24">
          <div className="grid gap-6 sm:grid-cols-3">
            {features.map((f, i) => (
              <div key={f.title} className="rounded-xl border border-border bg-card p-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                  {i + 1}
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-muted-foreground">
          ProfileEmail — built with Next.js, Supabase, Prisma &amp; Stripe.
        </div>
      </footer>
    </div>
  )
}
