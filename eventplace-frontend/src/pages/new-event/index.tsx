import { ArtistAutocomplete } from '@/components/artist-autocomplete'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import { eventSchema, type EventFormData } from '@/schema/event-schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { Calendar, MapPin, Plus, Ticket, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Page, PageHeader } from '@/components/page'
import { fieldClass } from '@/lib/utils'

interface ArtistOption {
  id: string
  username: string
  name: string
  avatar?: string | null
}

export function NewEvent() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedArtists, setSelectedArtists] = useState<ArtistOption[]>([])
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<EventFormData>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      appropriate_age: 'ADULT',
      ticketType: [{ name: '', price: 0, quantity: 1 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'ticketType',
  })

  async function onSubmit(data: EventFormData) {
    try {
      setLoading(true)
      setError(null)

      const payload = {
        ...data,
        banner: data.banner?.trim() ? data.banner : undefined,
        artistIds: selectedArtists.map((artist) => artist.id),
      }

      await api.post('/event', payload)
      navigate('/')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } }
      setError(error.response?.data?.message ?? 'Erro ao criar evento.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Page narrow>
        <PageHeader title="Criar evento" description="Preencha as informações para publicar seu evento." />

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold tracking-tight text-white">Sobre o evento</h2>

            <div>
              <Label className="text-white/80">Título</Label>
              <Input {...register('title')} placeholder="Festival de Verão 2026" className="mt-1.5" />
              {errors.title && <span className="mt-1.5 block text-xs text-red-300">{errors.title.message}</span>}
            </div>

            <div>
              <Label className="text-white/80">Descrição</Label>
              <textarea
                {...register('description')}
                placeholder="Conte os detalhes do seu evento..."
                rows={4}
                className={`mt-1.5 py-2.5 leading-6 ${fieldClass}`}
              />
              {errors.description && <span className="mt-1.5 block text-xs text-red-300">{errors.description.message}</span>}
            </div>

            <div>
              <Label className="text-white/80">Telefone</Label>
              <Input {...register('cellphone')} placeholder="(00) 00000-0000" className="mt-1.5" />
              {errors.cellphone && <span className="mt-1.5 block text-xs text-red-300">{errors.cellphone.message}</span>}
            </div>

            <ArtistAutocomplete selected={selectedArtists} onChange={setSelectedArtists} />

            <div>
              <Label className="text-white/80">Banner (URL)</Label>
              <Input {...register('banner')} placeholder="https://..." className="mt-1.5" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">Classificação</Label>
                <select
                  {...register('appropriate_age')}
                  className={`mt-1.5 h-10 ${fieldClass}`}
                >
                  <option value="ADULT">Adulto (18+)</option>
                  <option value="EVERYONE">Livre</option>
                </select>
                {errors.appropriate_age && <span className="mt-1.5 block text-xs text-red-300">{errors.appropriate_age.message}</span>}
              </div>

              <div>
                <Label className="text-white/80">Capacidade máxima</Label>
                <Input
                  type="number"
                  {...register('max_person_quantity')}
                  placeholder="500"
                  className="mt-1.5"
                />
                {errors.max_person_quantity && <span className="mt-1.5 block text-xs text-red-300">{errors.max_person_quantity.message}</span>}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
              <Calendar aria-hidden className="size-5 text-brand-soft" />
              Data e hora
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/80">Início</Label>
                <Input type="datetime-local" {...register('date')} className="mt-1.5" />
                {errors.date && <span className="mt-1.5 block text-xs text-red-300">{errors.date.message}</span>}
              </div>
              <div>
                <Label className="text-white/80">Término</Label>
                <Input type="datetime-local" {...register('endAt')} className="mt-1.5" />
                {errors.endAt && <span className="mt-1.5 block text-xs text-red-300">{errors.endAt.message}</span>}
              </div>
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

          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                <Ticket aria-hidden className="size-5 text-brand-soft" />
                Tipos de ingresso
              </h2>
              <Button
                type="button"
                variant="subtle"
                size="lg"
                onClick={() => append({ name: '', price: 0, quantity: 1 })}
                className="cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Adicionar tipo
              </Button>
            </div>

            {errors.ticketType?.root && (
              <span className="mt-1.5 block text-xs text-red-300">{errors.ticketType.root.message}</span>
            )}

            <div className="flex flex-col gap-3">
              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-2 items-end gap-3 rounded-xl border border-line bg-zinc-950/50 p-3 sm:grid-cols-[1fr_120px_120px_auto]">
                  <div className="col-span-2 sm:col-span-1">
                    <Label className="text-xs text-white/60">Nome</Label>
                    <Input {...register(`ticketType.${index}.name`)} placeholder="Pista" className="mt-1.5" />
                    {errors.ticketType?.[index]?.name && (
                      <span className="mt-1.5 block text-xs text-red-300">{errors.ticketType[index]?.name?.message}</span>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-white/60">Preço (R$)</Label>
                    <Input type="number" step="0.01" {...register(`ticketType.${index}.price`)} placeholder="50" className="mt-1.5" />
                  </div>
                  <div>
                    <Label className="text-xs text-white/60">Quantidade</Label>
                    <Input type="number" {...register(`ticketType.${index}.quantity`)} placeholder="100" className="mt-1.5" />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                    className="text-red-400 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30 cursor-pointer "
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

          <Button
            type="submit"
            disabled={loading}
            variant="brand"
            size="xl"
            className="w-full cursor-pointer"
          >
            {loading ? 'Criando evento...' : 'Publicar evento'}
          </Button>
        </form>
      </Page>
    </div>
  )
}