'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Word } from '@/types/word'

interface Props {
  words: Word[]
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function PillList({ items, color }: { items: string[]; color: string }) {
  if (!items || items.length === 0) return <span className="text-xs text-slate-300">—</span>
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span
          key={item}
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${color}`}
        >
          {item}
        </span>
      ))}
    </div>
  )
}

export default function WordsTable({ words }: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(true)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  async function handleDelete(id: string) {
    setDeletingId(id)
    startTransition(async () => {
      await fetch(`/api/words/${id}`, { method: 'DELETE' })
      router.refresh()
      setDeletingId(null)
    })
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/70 backdrop-blur-sm overflow-hidden">
      {/* ── Collapsible header ── */}
      <button
        onClick={() => setExpanded((v) => !v)}
        id="my-words-toggle"
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-50/60 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-sm">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              My Words
              {words.length > 0 && (
                <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  {words.length}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400">All words you&apos;ve added with translations &amp; synonyms</p>
          </div>
        </div>
        <svg
          className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* ── Collapsible body ── */}
      {expanded && (
        <div className="border-t border-slate-100 px-6 pb-6 pt-4">
          {words.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="mb-3 text-4xl">📖</div>
              <p className="text-sm font-medium text-slate-700">
                No words yet — add your first one above!
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Your saved words will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden sm:block overflow-x-auto -mx-1">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="pb-3 pl-1 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">English</th>
                      <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Bengali</th>
                      <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Synonyms</th>
                      <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Antonyms</th>
                      <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Added</th>
                      <th className="pb-3 pr-1 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Next review</th>
                      <th className="pb-3 pr-1 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">&nbsp;</th>
                    </tr>
                  </thead>
                  <tbody>
                    {words.map((w, i) => (
                      <tr
                        key={w.id}
                        className={`border-b border-slate-50 transition-colors hover:bg-slate-50/60 ${
                          i === words.length - 1 ? 'border-none' : ''
                        }`}
                      >
                        <td className="py-3 pl-1 font-semibold text-slate-800 align-top">{w.english_word}</td>
                        <td className="py-3 font-medium text-indigo-700 align-top">{w.bengali_translation}</td>
                        <td className="py-3 align-top max-w-[160px]">
                          <PillList items={w.synonyms ?? []} color="bg-emerald-50 text-emerald-700" />
                        </td>
                        <td className="py-3 align-top max-w-[160px]">
                          <PillList items={w.antonyms ?? []} color="bg-rose-50 text-rose-600" />
                        </td>
                        <td className="py-3 text-slate-400 align-top">{formatDate(w.created_at)}</td>
                        <td className="py-3 pr-1 text-slate-400 align-top">{formatDate(w.next_review_date)}</td>
                        <td className="py-3 pr-1 text-right align-top">
                          <button
                            onClick={() => handleDelete(w.id)}
                            disabled={isPending && deletingId === w.id}
                            title="Delete word"
                            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-red-50 hover:text-red-400 disabled:opacity-40"
                          >
                            {isPending && deletingId === w.id ? (
                              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                            ) : (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="sm:hidden space-y-3">
                {words.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-xl border border-slate-100 bg-white p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800">{w.english_word}</p>
                        <p className="mt-0.5 text-sm font-medium text-indigo-700">
                          {w.bengali_translation}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDelete(w.id)}
                        disabled={isPending && deletingId === w.id}
                        className="ml-3 flex-shrink-0 rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-red-50 hover:text-red-400 disabled:opacity-40"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    {/* Synonyms & antonyms on mobile */}
                    {((w.synonyms?.length ?? 0) > 0 || (w.antonyms?.length ?? 0) > 0) && (
                      <div className="mt-3 space-y-1.5">
                        {(w.synonyms?.length ?? 0) > 0 && (
                          <div>
                            <span className="text-xs text-slate-400 mr-1.5">Synonyms:</span>
                            <PillList items={w.synonyms ?? []} color="bg-emerald-50 text-emerald-700" />
                          </div>
                        )}
                        {(w.antonyms?.length ?? 0) > 0 && (
                          <div>
                            <span className="text-xs text-slate-400 mr-1.5">Antonyms:</span>
                            <PillList items={w.antonyms ?? []} color="bg-rose-50 text-rose-600" />
                          </div>
                        )}
                      </div>
                    )}

                    <p className="mt-2 text-xs text-slate-400">
                      Added {formatDate(w.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
