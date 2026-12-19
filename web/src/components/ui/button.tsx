import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'btn-press focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-sans text-sm font-semibold disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-signal text-ink-950 hover:bg-signal-400',
        destructive: 'bg-danger text-ink-950 hover:bg-[#ff8585]',
        outline: 'border border-border bg-transparent text-fg-soft hover:border-white/20 hover:bg-white/[0.04] hover:text-fg',
        secondary: 'border border-white/[0.06] bg-raised text-fg-soft hover:bg-ink-700 hover:text-fg',
        ghost: 'text-fg-muted hover:bg-white/[0.05] hover:text-fg',
        link: 'rounded-md text-signal-300 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 text-sm',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-10 w-10 rounded-xl',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button type={type} className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  ),
)
Button.displayName = 'Button'

export { Button, buttonVariants }
