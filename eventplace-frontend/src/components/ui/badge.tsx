import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import * as React from "react"

import { cn } from "@/lib/utils"

// Todas as tags do app têm a mesma altura, cantos e peso. Os estados
// (status) levam um ponto na cor do estado; classificações usam contorno.
const dot = "before:size-1.5 before:shrink-0 before:rounded-full before:bg-current"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-md border px-2 text-xs leading-none font-medium whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-brand/40 [&>svg]:pointer-events-none [&>svg]:size-3.5!",
  {
    variants: {
      variant: {
        default: "border-transparent bg-brand text-white",
        secondary: "border-line bg-white/5 text-white/70",
        outline: "border-white/15 bg-transparent text-white/70",
        brand: "border-brand/30 bg-brand/10 text-brand-soft",
        age: "border-white/15 bg-transparent text-white/75",
        destructive: `${dot} border-red-500/25 bg-red-500/10 text-red-300`,
        success: `${dot} border-emerald-500/25 bg-emerald-500/10 text-emerald-300`,
        warning: `${dot} border-amber-500/25 bg-amber-500/10 text-amber-300`,
        info: `${dot} border-sky-500/25 bg-sky-500/10 text-sky-300`,
        willHappen: `${dot} border-sky-500/25 bg-sky-500/10 text-sky-300`,
        ongoing: `${dot} border-emerald-500/25 bg-emerald-500/10 text-emerald-300`,
        finished: `${dot} border-white/10 bg-white/5 text-white/55`,
        ghost: "border-transparent hover:bg-white/5",
        link: "border-transparent text-brand-soft underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge }
