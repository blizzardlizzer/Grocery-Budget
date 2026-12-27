import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

interface GoogleIdentity {
  accounts: {
    id: {
      initialize(options: {
        client_id: string
        nonce: string
        callback: (response: { credential: string }) => void
      }): void
      renderButton(parent: HTMLElement, options: Record<string, string>): void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

const clientId: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID

function loadGoogle(): Promise<GoogleIdentity> {
  return new Promise((resolve, reject) => {
    if (window.google) return resolve(window.google)
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => resolve(window.google!)
    script.onerror = () => {
      script.remove()
      reject(new Error('Google sign-in did not load'))
    }
    document.head.append(script)
  })
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Google's own sign-in button. Google returns an ID token straight to this page,
 * so its sign-in window names this site instead of the Supabase project.
 */
export function GoogleButton() {
  const container = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!clientId || !supabase) return
    let cancelled = false
    // Google signs the hash into the token and Supabase checks it against the
    // original, so a token captured elsewhere cannot be replayed here.
    const nonce = crypto.randomUUID()

    Promise.all([loadGoogle(), sha256Hex(nonce)]).then(
      ([google, hashedNonce]) => {
        if (cancelled || !container.current) return
        google.accounts.id.initialize({
          client_id: clientId,
          nonce: hashedNonce,
          callback: async ({ credential }) => {
            const { error } = await supabase!.auth.signInWithIdToken({
              provider: 'google',
              token: credential,
              nonce,
            })
            if (error) setError(`Sign-in failed: ${error.message}`)
          },
        })
        google.accounts.id.renderButton(container.current, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
        })
      },
      () => !cancelled && setError('Google sign-in did not load. Check your connection.'),
    )

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <div ref={container} />
      {error && (
        <p role="alert" className="worse">
          {error}
        </p>
      )}
    </>
  )
}
