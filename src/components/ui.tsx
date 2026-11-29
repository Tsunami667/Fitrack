import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

export function PageHeader({ title, back, right }: { title: ReactNode; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur pt-safe border-b border-line/50">
      <div className="flex items-center gap-2 h-14 px-4 max-w-2xl mx-auto">
        {back && (
          <button onClick={() => nav(-1)} className="-ml-2 p-2 rounded-full hover:bg-surface" aria-label="Retour">
            <ChevronLeft size={22} />
          </button>
        )}
        <h1 className="text-lg font-semibold truncate flex-1">{title}</h1>
        {right}
      </div>
    </header>
  )
}

export function Sheet({ open, onClose, title, children, full }: {
  open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; full?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={`relative w-full sm:max-w-lg bg-surface rounded-t-2xl sm:rounded-2xl flex flex-col pb-safe ${full ? 'h-[92vh]' : 'max-h-[85vh]'}`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-line">
          <div className="font-semibold">{title}</div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-surface-2" aria-label="Fermer"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

export function Button({ variant = 'primary', className = '', ...p }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'bg-accent text-white hover:bg-accent/90',
    secondary: 'bg-surface-2 text-white hover:bg-line',
    ghost: 'text-accent hover:bg-surface',
    danger: 'bg-danger/15 text-danger hover:bg-danger/25',
  }[variant]
  return (
    <button
      {...p}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-medium transition disabled:opacity-40 ${styles} ${className}`}
    />
  )
}

export function Card({ className = '', ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={`bg-surface rounded-2xl border border-line/60 ${className}`} />
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="text-center py-12 px-6 text-muted">
      <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-surface flex items-center justify-center">{icon}</div>
      <div className="font-medium text-white mb-1">{title}</div>
      <div className="text-sm">{children}</div>
    </div>
  )
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="font-semibold">{value}</div>
    </div>
  )
}
