import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hasEdgeSpaces, PASSWORD_EDGE_SPACE_MESSAGE } from '@/lib/credentials'

export function UpdatePasswordPage() {
  const [oldPassword, setOldPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.')
      return
    }

    if (hasEdgeSpaces(password)) {
      setError(PASSWORD_EDGE_SPACE_MESSAGE)
      return
    }

    if (password.length < 6) {
      setError('A nova senha deve ter no mínimo 6 caracteres.')
      return
    }

    try {
      setLoading(true)
      await api.put('/user/password', { oldPassword, password })
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } }
      setError(error.response?.data?.message ?? 'Erro ao atualizar a senha.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/30">
            <KeyRound aria-hidden className="size-6 text-emerald-300" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Senha atualizada</h1>
          <p className="text-sm text-white/60">
            Entre de novo com a senha nova. Você vai para o login em instantes.
          </p>
          <Link
            to="/login"
            className="mt-2 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Ir para o login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-brand/10 ring-1 ring-brand/30">
              <KeyRound aria-hidden className="size-5 text-brand-soft" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Alterar senha</h1>
          </div>
          <p className="mt-3 text-sm text-white/60">
            Confirme a senha atual e escolha a nova.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6"
        >
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <Label className="text-white/80">Senha atual</Label>
            <div className="relative">
              <Input
                type={showOld ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowOld((v) => !v)}
                aria-label="Mostrar ou esconder a senha"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-white/45 hover:text-white"
              >
                {showOld ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-white/80">Nova senha</Label>
            <div className="relative">
              <Input
                type={showNew ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label="Mostrar ou esconder a senha"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-white/45 hover:text-white"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-white/50">Mínimo de 6 caracteres, sem espaço no começo ou no fim.</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-white/80">Confirmar nova senha</Label>
            <div className="relative">
              <Input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label="Mostrar ou esconder a senha"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-white/45 hover:text-white"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            variant="brand"
            size="xl"
            className="w-full cursor-pointer"
          >
            {loading ? 'Atualizando...' : 'Atualizar senha'}
          </Button>

          <Link
            to="/profile"
            className="text-center text-sm text-white/55 hover:text-white"
          >
            Cancelar e voltar ao perfil
          </Link>
        </form>
      </div>
    </div>
  )
}