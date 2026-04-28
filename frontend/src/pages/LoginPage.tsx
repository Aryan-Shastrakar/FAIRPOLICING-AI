import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { login } from '../auth'

type LoginErrors = {
  username?: string
  password?: string
  form?: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const fromPath = useMemo(() => {
    const state = location.state as { from?: { pathname?: string } } | null
    return state?.from?.pathname && state.from.pathname !== '/login'
      ? state.from.pathname
      : '/dashboard'
  }, [location.state])

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<LoginErrors>({})

  const validate = () => {
    const next: LoginErrors = {}
    if (!username.trim()) next.username = 'Username is required'
    if (!password) next.password = 'Password is required'
    return next
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      // Basic placeholder auth. Replace with your API call later.
      // Example: POST /api/login and store a token instead.
      login()
      navigate(fromPath, { replace: true })
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Login failed',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="bg-white border border-gray-200 shadow-sm">
          <div className="px-6 py-5 border-b border-gray-200 bg-[#0B1F3B] text-white">
            <div className="text-sm font-semibold tracking-wide">
              FairPolicing AI
            </div>
            <div className="text-xs text-white/80 mt-0.5">
              Sign in to continue
            </div>
          </div>

          <form className="px-6 py-5" onSubmit={onSubmit}>
            <label className="block text-sm font-semibold text-gray-800">
              Username
            </label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={[
                'mt-2 w-full border rounded-sm px-3 py-2 text-sm bg-white',
                'focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]',
                errors.username ? 'border-red-300' : 'border-gray-300',
              ].join(' ')}
              autoComplete="username"
              placeholder="commissioner"
            />
            {errors.username ? (
              <div className="mt-1 text-xs text-red-700">{errors.username}</div>
            ) : null}

            <label className="block text-sm font-semibold text-gray-800 mt-4">
              Password
            </label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={[
                'mt-2 w-full border rounded-sm px-3 py-2 text-sm bg-white',
                'focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]',
                errors.password ? 'border-red-300' : 'border-gray-300',
              ].join(' ')}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
            />
            {errors.password ? (
              <div className="mt-1 text-xs text-red-700">{errors.password}</div>
            ) : null}

            {errors.form ? (
              <div className="mt-4 text-xs text-red-700 border border-red-200 bg-red-50 px-3 py-2">
                {errors.form}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full bg-[#1D4ED8] text-white text-sm font-semibold px-4 py-2 rounded-sm hover:bg-[#1E40AF] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>

            <div className="mt-4 text-xs text-gray-600 leading-relaxed">
              Demo login: any username/password works for now.
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

