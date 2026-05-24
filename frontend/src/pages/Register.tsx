import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function Register() {
  const register = useAuthStore((s) => s.register)
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: { preventDefault: () => void }) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await register(username, email, password)
      navigate('/')
    } catch {
      setError('Registration failed. Username or email may already be taken.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#313338]">
      <div className="w-full max-w-sm bg-[#2b2d31] rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-[#f2f3f5] mb-1">Create an account</h1>
        <p className="text-sm text-[#80848e] mb-6">Join the chat</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#b5bac1] uppercase tracking-wide">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="bg-[#1e1f22] border border-[#1e1f22] text-[#dbdee1] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#5865f2]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#b5bac1] uppercase tracking-wide">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-[#1e1f22] border border-[#1e1f22] text-[#dbdee1] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#5865f2]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#b5bac1] uppercase tracking-wide">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="bg-[#1e1f22] border border-[#1e1f22] text-[#dbdee1] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#5865f2]"
            />
          </div>

          {error && <p className="text-sm text-[#f23f43]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white font-medium rounded px-4 py-2 text-sm transition-colors mt-1"
          >
            {loading ? 'Creating account...' : 'Continue'}
          </button>
        </form>

        <p className="text-sm text-[#80848e] mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-[#00a8fc] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
