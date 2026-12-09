import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { EventDTO } from '@/interface/event-interface'
import api from '@/lib/api'
import { editEventSchema, type EditEventFormData } from '@/schema/event-schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { Calendar, Lock, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'

// O input datetime-local trabalha com a hora local, sem fuso.
function toLocalInput(iso: string) {
  const date = new Date(iso)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

const inputClass = 'mt-1 bg-black border-white/15 text-white disabled:opacity-50'

export function EditEvent() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSales, setHasSales] = useState(false)
  const [started, setStarted] = useState(false)
  const [title, setTitle] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditEventFormData>({ resolver: zodResolver(editEventSchema) })

  useEffect(() => {
    let ignore = false

    api
      .get<EventDTO>(`/event/${id}`)
      .then(({ data }) => {
        if (ignore) return
        setTitle(data.title)
        setHasSales(Boolean(data.hasSales))
        setStarted(data.status !== 'WILL_HAPPEN')
        reset({
          title: data.title,
          description: data.description,
          cellphone: data.cellphone,
          banner: data.banner ?? '',
          appropriate_age: data.appropriate_age,
          max_person_quantity: data.max_person_quantity,
          date: toLocalInput(data.date),
          endAt: toLocalInput(data.endAt),
          cep: data.cep,
          number: data.localization?.[0]?.number ?? '',
          complement: data.localization?.[0]?.complement ?? '',
        })
      })
      .catch(() => {
        if (!ignore) setError('Não foi possível carregar o evento.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [id, reset])

  async function onSubmit(data: EditEventFormData) {
    try {
      setSaving(true)
      setError(null)

      // Campos travados chegam como undefined e não vão no pedido.
      const payload = {
        ...data,
        banner: data.banner?.trim() ? data.banner : undefined,
        date: data.date ? new Date(data.date).toISOString() : undefined,
        endAt: data.endAt ? new Date(data.endAt).toISOString() : undefined,
      }

      await api.patch(`/event/${id}`, payload)
      navigate('/my/event')
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string | string[] } } }
      const message = response.response?.data?.message
      setError(Array.isArray(message) ? message.join(' ') : message ?? 'Erro ao salvar o evento.')
    } finally {
      setSaving(false)
    }
  }

  // Depois da primeira venda ou do início do evento, o que muda o que a
  // pessoa comprou fica travado.
  const locked = { disabled: hasSales || started }

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center text-sm text-white/40">Carregando...</div>
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <main className="mx-auto max-w-7xl">
        <div className="mb-8 border-b-2 border-purple-500/50 pb-3">
          <h1 className="text-3xl font-bold text-white">
            Editar <span className="text-[#7C3AED] font-bold text-4xl sm:text-5xl md:text-[56px]">evento</span>
          </h1>
          <p className="mt-1 text-sm text-white/40">{title}</p>
        </div>

        {(hasSales || started) && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              {started ? 'Este evento já começou.' : 'Este evento já tem ingressos vendidos.'} Título, data, término,
              endereço, classificação e lotação não podem mais mudar, para não alterar o que as pessoas compraram.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-2xl border border-white/7 bg-zinc-900 p-5">
            <h2 className="text-base font-semibold text-white">Sobre o evento</h2>

            <div>
              <Label className="text-white/60">Título</Label>
              <Input {...register('title', locked)} className={inputClass} />
              {errors.title && <span className="text-xs text-red-400">{errors.title.message}</span>}
            </div>

            <div>
              <Label className="text-white/60">Descrição</Label>
              <textarea
                {...register('description')}
                rows={4}
                className="mt-1 w-full rounded-md border border-white/15 bg-black p-3 text-sm text-white outline-none focus:border-purple-500/50"
              />
              {errors.description && <span className="text-xs text-red-400">{errors.description.message}</span>}
            </div>

            <div>
              <Label className="text-white/60">Telefone</Label>
              <Input {...register('cellphone')} className={inputClass} />
              {errors.cellphone && <span className="text-xs text-red-400">{errors.cellphone.message}</span>}
            </div>

            <div>
              <Label className="text-white/60">Banner (URL)</Label>
              <Input {...register('banner')} placeholder="https://..." className={inputClass} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/60">Classificação</Label>
                <select
                  {...register('appropriate_age', locked)}
                  className="mt-1 h-10 w-full rounded-md border border-white/15 bg-black px-3 text-sm text-white outline-none focus:border-purple-500/50 disabled:opacity-50"
                >
                  <option value="ADULT">Adulto (18+)</option>
                  <option value="EVERYONE">Livre</option>
                </select>
              </div>

              <div>
                <Label className="text-white/60">Capacidade máxima</Label>
                <Input type="number" {...register('max_person_quantity', locked)} className={inputClass} />
                {errors.max_person_quantity && (
                  <span className="text-xs text-red-400">{errors.max_person_quantity.message}</span>
                )}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border border-white/7 bg-zinc-900 p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Calendar className="h-4 w-4 text-purple-400" />
              Data e hora
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/60">Início</Label>
                <Input type="datetime-local" {...register('date', locked)} className={inputClass} />
                {errors.date && <span className="text-xs text-red-400">{errors.date.message}</span>}
              </div>
              <div>
                <Label className="text-white/60">Término</Label>
                <Input type="datetime-local" {...register('endAt', locked)} className={inputClass} />
                {errors.endAt && <span className="text-xs text-red-400">{errors.endAt.message}</span>}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border border-white/7 bg-zinc-900 p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <MapPin className="h-4 w-4 text-purple-400" />
              Localização
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/60">CEP</Label>
                <Input {...register('cep', locked)} maxLength={8} className={inputClass} />
                {errors.cep && <span className="text-xs text-red-400">{errors.cep.message}</span>}
              </div>
              <div>
                <Label className="text-white/60">Número</Label>
                <Input {...register('number', locked)} className={inputClass} />
                {errors.number && <span className="text-xs text-red-400">{errors.number.message}</span>}
              </div>
            </div>
            <div>
              <Label className="text-white/60">Complemento (opcional)</Label>
              <Input {...register('complement', locked)} placeholder="Apto, bloco, sala" className={inputClass} />
              {errors.complement && <span className="text-xs text-red-400">{errors.complement.message}</span>}
            </div>
          </section>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" disabled={saving} className="h-11 flex-1 cursor-pointer bg-purple-600 hover:bg-purple-700">
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </Button>
            <Button type="button" variant="outline" className="h-11 flex-1 cursor-pointer border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={() => navigate('/my/event')}>
              Cancelar
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}
