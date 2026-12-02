import { forwardRef } from 'react'
import type {
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  SelectHTMLAttributes,
  ReactNode,
} from 'react'
import { cn } from '../../lib/cn'

// ---- Label + error wrapper -----------------------------------
interface FieldProps {
  label?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Field({ label, error, hint, required, children, className }: FieldProps) {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label className="saga-label">
          {label}
          {required && <span className="text-clay-500"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-clay-600">{error}</p>}
    </div>
  )
}

// ---- Input ----------------------------------------------------
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...rest }, ref) => (
    <input ref={ref} className={cn('saga-input', className)} {...rest} />
  ),
)
Input.displayName = 'Input'

// ---- Textarea -------------------------------------------------
export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...rest }, ref) => (
  <textarea ref={ref} className={cn('saga-input min-h-24 resize-y', className)} {...rest} />
))
Textarea.displayName = 'Textarea'

// ---- Select ---------------------------------------------------
export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...rest }, ref) => (
  <select ref={ref} className={cn('saga-input cursor-pointer pr-9', className)} {...rest}>
    {children}
  </select>
))
Select.displayName = 'Select'
