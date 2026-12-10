import { cva } from "class-variance-authority"

// Variantes do botão num arquivo próprio: o Fast Refresh do Vite só
// funciona quando o arquivo do componente exporta apenas componentes.
export const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",

        brand:
          "bg-brand font-semibold text-white hover:bg-brand-hover disabled:bg-white/8 disabled:text-white/40 disabled:opacity-100",

        subtle:
          "border-line bg-white/5 text-white hover:bg-white/10",

        danger:
          "border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",

        dangerSolid:
          "bg-red-600 font-semibold text-white hover:bg-red-500",

        event:
          "bg-violet-600 text-white hover:bg-violet-500 shadow-lg shadow-violet-600/25 hover:shadow-violet-500/40",

        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground",

        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",

        ghost:
          "hover:bg-muted hover:text-foreground",

        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20",

        link:
          "text-primary underline-offset-4 hover:underline",
      },

      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",

        xs:
          "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs",

        sm:
          "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem]",

        lg:
          "h-9 gap-1.5 px-2.5",

        xl:
          "h-11 gap-2 rounded-xl px-4 text-sm",

        icon: "size-8",

        "icon-xs": "size-6",

        "icon-sm": "size-7",

        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)
