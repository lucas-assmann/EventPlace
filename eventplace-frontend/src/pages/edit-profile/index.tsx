// pages/edit-profile.tsx
import { EditProfileSkeleton } from '@/components/skeleton/edit-profile-skeleton.index'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import { profileSchema, type ProfileFormData } from '@/schema/profile-schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, Mail, MapPin, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Page, PageHeader } from '@/components/page'

export function EditProfile() {
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newEmail, setNewEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)
  const [emailMessage, setEmailMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const navigate = useNavigate()

  async function handleChangeEmail() {
    try {
      setEmailLoading(true)
      setEmailMessage(null)
      const { data } = await api.put<{ message: string; pending: boolean }>('/user/email', {
        email: newEmail.trim(),
        password: emailPassword,
      })
      // Sem confirmação por e-mail (demonstração), a troca já valeu.
      setEmailMessage({
        ok: true,
        text: data.pending ? `${data.message} Confira a caixa de entrada de ${newEmail}.` : data.message,
      })
      setNewEmail('')
      setEmailPassword('')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string | string[] } } }
      const message = error.response?.data?.message
      setEmailMessage({ ok: false, text: (Array.isArray(message) ? message[0] : message) ?? 'Erro ao trocar o email.' })
    } finally {
      setEmailLoading(false)
    }
  }

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  })

  useEffect(() => {
    api.get('/user')
      .then((response) => {
        const user = response.data
        reset({
          name: user.name,
          username: user.username,
          email: user.email,
          avatar: user.avatar ?? '',
          birthDate: user.birthDate?.slice(0, 10),
          cep: user.cep,
          number: user.localization?.[0]?.number ?? '',
          complement: user.localization?.[0]?.complement ?? '',
          cellphone: user.cellphone ?? '',
        })
      })
      .catch(console.error)
      .finally(() => setFetching(false))
  }, [reset])

  async function onSubmit(data: ProfileFormData) {
    try {
      setLoading(true)
      setError(null)

      // O email tem uma troca própria, com confirmação pelo novo endereço.
      const payload = {
        ...data,
        email: undefined,
        avatar: data.avatar?.trim() ? data.avatar : undefined,
      }

      await api.patch('/user', payload)
      navigate('/profile')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } }
      setError(error.response?.data?.message ?? 'Erro ao atualizar perfil.')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return <EditProfileSkeleton />
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Page narrow>
        <PageHeader title="Editar perfil" description="Atualize suas informações pessoais." />

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
              <User aria-hidden className="size-5 text-brand-soft" />
              Dados pessoais
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">Nome</Label>
                <Input {...register('name')} placeholder="João Dias" className="mt-1.5" />
                {errors.name && <span className="mt-1.5 block text-xs text-red-300">{errors.name.message}</span>}
              </div>
              <div>
                <Label className="text-white/80">Username</Label>
                <Input {...register('username')} placeholder="joaodias" className="mt-1.5" />
                {errors.username && <span className="mt-1.5 block text-xs text-red-300">{errors.username.message}</span>}
              </div>
            </div>

            <div>
              <Label className="text-white/80">Email</Label>
              <Input type="email" readOnly {...register('email')} className="mt-1.5" />
              <p className="mt-1 text-xs text-white/40">Para trocar, use a seção "Trocar email" abaixo.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">Data de nascimento</Label>
                <Input type="date" {...register('birthDate')} className="mt-1.5" />
                {errors.birthDate && <span className="mt-1.5 block text-xs text-red-300">{errors.birthDate.message}</span>}
              </div>
              <div>
                <Label className="text-white/80">Avatar (URL)</Label>
                <Input {...register('avatar')} placeholder="https://..." className="mt-1.5" />
                {errors.avatar && <span className="mt-1.5 block text-xs text-red-300">{errors.avatar.message}</span>}
              </div>
            </div>

            <div>
              <Label className="text-white/80">Número de telefone</Label>
              <Input type="tel" {...register('cellphone')} placeholder="(11) 99999-9999" className="mt-1.5" />
              {errors.cellphone && <span className="mt-1.5 block text-xs text-red-300">{errors.cellphone.message}</span>}
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
              <MapPin aria-hidden className="size-5 text-brand-soft" />
              Localização
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">CEP</Label>
                <Input {...register('cep')} placeholder="01310100" maxLength={8} className="mt-1.5" />
                {errors.cep && <span className="mt-1.5 block text-xs text-red-300">{errors.cep.message}</span>}
              </div>
              <div>
                <Label className="text-white/80">Número</Label>
                <Input {...register('number')} placeholder="100" className="mt-1.5" />
                {errors.number && <span className="mt-1.5 block text-xs text-red-300">{errors.number.message}</span>}
              </div>
            </div>
            <div>
              <Label className="text-white/80">Complemento (opcional)</Label>
              <Input {...register('complement')} placeholder="Apto, bloco, sala" className="mt-1.5" />
              {errors.complement && <span className="mt-1.5 block text-xs text-red-300">{errors.complement.message}</span>}
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
              <Mail aria-hidden className="size-5 text-brand-soft" />
              Trocar email
            </h2>
            <p className="text-sm text-white/55">
              Enviamos um link para o novo email. A troca só vale depois que você confirmar por ele.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">Novo email</Label>
                <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="novo@exemplo.com" className="mt-1.5" />
              </div>
              <div>
                <Label className="text-white/80">Senha atual</Label>
                <Input type="password" value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} className="mt-1.5" />
              </div>
            </div>
            {emailMessage && (
              <p className={emailMessage.ok ? 'text-sm text-emerald-300' : 'text-sm text-red-300'}>{emailMessage.text}</p>
            )}
            <Button
              type="button"
              variant="subtle"
              size="lg"
              disabled={emailLoading || !newEmail || !emailPassword}
              onClick={handleChangeEmail}
              className="w-fit cursor-pointer"
            >
              {emailLoading ? 'Enviando...' : 'Enviar link de confirmação'}
            </Button>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
              <KeyRound aria-hidden className="size-5 text-brand-soft" />
              Senha
            </h2>
            <p className="text-sm text-white/55">
              Para alterar sua senha, acesse a página dedicada de segurança.
            </p>
            <Button
              asChild
              type="button"
              variant="subtle"
              size="lg"
              className="w-fit"
            >
              <Link to="/profile/password">Alterar senha</Link>
            </Button>
          </section>

          {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

          <Button
            type="submit"
            disabled={loading}
            variant="brand"
            size="xl"
            className="w-full cursor-pointer"
          >
            {loading ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </form>
      </Page>
    </div>
  )
}