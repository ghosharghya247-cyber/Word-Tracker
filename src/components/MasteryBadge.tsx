/**
 * MasteryBadge
 * A small, restrained pill that communicates a word's mastery level.
 * Purely presentational — receives a pre-computed MasteryLevel.
 */
import type { MasteryLevel } from '@/types/word'

interface Props {
  level: MasteryLevel
  size?: 'sm' | 'md'
}

const CONFIG: Record<
  MasteryLevel,
  { label: string; dot: string; pill: string }
> = {
  new: {
    label: 'New',
    dot: 'bg-slate-400',
    pill: 'bg-slate-50 text-slate-500 border-slate-200',
  },
  learning: {
    label: 'Learning',
    dot: 'bg-amber-400',
    pill: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  familiar: {
    label: 'Familiar',
    dot: 'bg-sky-400',
    pill: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  mastered: {
    label: 'Mastered',
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
}

export default function MasteryBadge({ level, size = 'sm' }: Props) {
  const c = CONFIG[level]
  const textSize = size === 'md' ? 'text-xs' : 'text-[10px]'
  const px = size === 'md' ? 'px-2.5 py-0.5' : 'px-2 py-0.5'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${textSize} ${px} ${c.pill}`}
    >
      <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  )
}
