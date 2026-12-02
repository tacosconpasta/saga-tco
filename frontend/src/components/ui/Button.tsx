import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft' | 'sun'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  fullWidth?: boolean
}

const variants: Record<Variant, string> = {
  primary:
    'bg-clay-500 text-bone-50 hover:bg-clay-600 active:bg-clay-700 shadow-sm shadow-clay-900/20',
  sun: 'bg-sun-400 text-clay-900 hover:bg-sun-500 active:bg-sun-600 shadow-sm shadow-sun-600/20',
  secondary:
    'bg-white text-ink-900 border border-bone-300 hover:border-clay-300 hover:bg-bone-50',
  soft: 'bg-clay-50 text-clay-700 hover:bg-clay-100',
  ghost: 'text-ink-600 hover:bg-bone-100 hover:text-ink-900',
  danger: 'bg-clay-700 text-bone-50 hover:bg-clay-800 active:bg-clay-900',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-[0.55rem] gap-1.5',
  md: 'h-11 px-5 text-[0.95rem] rounded-[0.65rem] gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = 'primary', size = 'md', loading, fullWidth, className, children, disabled, ...rest },
    ref,
  ) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bone-50',
        'disabled:opacity-55 disabled:pointer-events-none select-none',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  ),
)
Button.displayName = 'Button'
