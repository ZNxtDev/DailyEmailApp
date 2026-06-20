import type { Metadata } from 'next'
import { getProfile } from '@/lib/profile'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const metadata: Metadata = { title: 'Dashboard · ProfileEmail' }

const upcoming = [
  { title: 'Topics & sources', desc: 'Choose what your digest covers.', milestone: 'Milestone 2' },
  { title: 'Daily digest', desc: 'Curated email at your chosen time.', milestone: 'Milestone 3' },
  { title: 'Billing', desc: 'Upgrade to Pro and manage your plan.', milestone: 'Milestone 4' },
  { title: 'History', desc: 'See every digest you have received.', milestone: 'Milestone 5' },
]

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const profile = user ? await getProfile(user.id) : null

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome{profile?.displayName ? `, ${profile.displayName}` : ''}.
        </h1>
        <p className="mt-1 text-muted-foreground">
          Your account is set up. The digest experience is being built out milestone by milestone.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your profile</CardTitle>
          <CardDescription>Defaults you can change once profile settings ship (Milestone 2).</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium">{profile?.status ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Frequency</dt>
              <dd className="font-medium">{profile?.frequency ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Send hour</dt>
              <dd className="font-medium">{profile ? `${String(profile.sendHour).padStart(2, '0')}:00` : '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Timezone</dt>
              <dd className="font-medium">{profile?.timezone ?? '—'}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Coming next
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {upcoming.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription>{item.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {item.milestone}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
