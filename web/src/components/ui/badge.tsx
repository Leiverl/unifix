import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5 whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-signal/30 bg-signal/10 text-signal-300',
        secondary: 'border-white/10 bg-white/5 text-fg-soft',
        destructive: 'border-danger/30 bg-danger/10 text-danger',
        outline: 'border-white/10 bg-transparent text-fg-muted',
        success: 'border-ok/30 bg-ok/10 text-ok',
        warning: 'border-warn/30 bg-warn/10 text-warn',
        info: 'border-info/30 bg-info/10 text-info',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
