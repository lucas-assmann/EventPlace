import { Button } from '@/components/ui/button'
import { TypographyH1, TypographyP } from '@/components/ui/typography'
import { useNavigate } from 'react-router-dom'

export function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#05030a]">

      <div className="relative flex flex-col items-center text-center">
        <div className="relative">
          <span
            className="text-[clamp(120px,20vw,220px)] font-black leading-none text-transparent"
            style={{
              WebkitTextStroke: '2px rgba(124,58,237,0.5)',
              textShadow: '0 0 80px rgba(124,58,237,0.4)',
            }}
          >
            404
          </span>
        </div>

        <TypographyH1 className="mb-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Página não encontrada
        </TypographyH1>
        <TypographyP className="mb-6 max-w-sm leading-relaxed text-white/60">
          O endereço pode estar errado, ou o evento foi removido.
        </TypographyP>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="subtle" size="xl" onClick={() => navigate(-1)} className="cursor-pointer">
            Voltar
          </Button>
          <Button
            onClick={() => navigate('/')}
            variant="brand"
            size="xl"
            className="cursor-pointer"
          >
            Ir para o início
          </Button>
        </div>
      </div>
    </div>
  )
}