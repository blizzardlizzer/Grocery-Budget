import { type FormEvent, useState } from 'react'
import { supabase } from './supabase'

export function SignInForm() {
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    const credentials = { email, password }
    // On success the session changes and this form is replaced by the app.
    const { data, error } = creating
      ? await supabase.auth.signUp(credentials)
      : await supabase.auth.signInWithPassword(credentials)
    if (error) setError(error.message)
    // No session after sign-up means the project still asks users to confirm by email.
    else if (!data.session) setError('Check your email to confirm your account, then sign in.')
    setBusy(false)
  }

  return (
    <>
      <form onSubmit={submit}>
        <label>
          Email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            minLength={creating ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button disabled={busy}>{creating ? 'Create account' : 'Sign in'}</button>
      </form>
      {error && (
        <p role="alert" className="worse">
          {error}
        </p>
      )}
      <p>
        <button
          className="link"
          onClick={() => {
            setCreating(!creating)
            setError('')
          }}
        >
          {creating ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>
      </p>
    </>
  )
}
