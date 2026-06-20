import type { Metadata } from 'next'
import { SignInForm } from '@/components/auth/sign-in-form'
import { Alert } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const metadata: Metadata = { title: 'Sign in · ProfileEmail' }

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; error?: string }>
}) {
  const sp = await searchParams

  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to your ProfileEmail account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {sp.error ? <Alert variant="destructive">Could not sign you in. Please try again.</Alert> : null}
        <SignInForm redirectTo={sp.redirectTo} />
      </CardContent>
    </Card>
  )
}
