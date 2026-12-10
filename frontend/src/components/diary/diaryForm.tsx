'use client'

import { useState } from 'react'
import Link from 'next/link'
import { api, indexAllMissing } from '@/lib/api'
import { useAiConsent } from '@/components/ui/ai-consent'
import { DIARY_ENTRIES_QUERY_KEY } from '@/lib/hooks/useDiary'
import { useToast } from '@/components/ui/toast'
import { friendlyError } from '@/lib/errors'
import { useT, type MessageKey } from '@/lib/i18n'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRequireAuth } from '@/utils/auth-context'
import { MOODS, LEVELS, MAX_MIX, buildMix, moodLabelKey } from '@/lib/moods'

const TAGS: { value: string; labelKey: MessageKey }[] = [
  { value: 'General', labelKey: 'diary.tagGeneral' },
  { value: 'Work', labelKey: 'diary.tagWork' },
  { value: 'Idea', labelKey: 'diary.tagIdea' },
  { value: 'Feeling', labelKey: 'diary.tagFeeling' },
]

export default function DiaryForm({ onSaved }: { onSaved?: () => void }) {
  const [content, setContent] = useState('')
  const [tag, setTag] = useState('General')
  const [mood, setMood] = useState<string | null>(null)
  const [intensity, setIntensity] = useState<1 | 2 | 3>(2)
  // Up to two more feelings can join the first, which is the cap the API enforces
  // (mood_mix holds at most three). The first keeps the largest weight, so the
  // painting reads as one mood carrying traces of the others.
  const [extraMoods, setExtraMoods] = useState<string[]>([])
  const [showExtra, setShowExtra] = useState(false)
  const [lastSavedTag, setLastSavedTag] = useState<string | null>(null)
  const [indexMissing, setIndexMissing] = useState(false)
  const [indexing, setIndexing] = useState(false)
  const queryClient = useQueryClient()
  const ensureAuth = useRequireAuth()
  const ensureConsent = useAiConsent()
  const toast = useToast()
  const t = useT()
  const preview = buildMix(mood ? [mood, ...extraMoods] : [], intensity) ?? []

  const mutation = useMutation({
    mutationFn: async (payload: { content: string; tag: string; mood: string | null; intensity: number; moods: string[] }) => {
      const { data, error } = await api.notes.post({
        content: payload.content,
        tag: payload.tag,
        // The server reads the consent record itself; the client no longer
        // asserts it. The entry is stored either way.
        // The image endpoint paints from this. Null means "no mood", and the
        // endpoint says so instead of inventing one.
        mood: payload.mood ?? undefined,
        moodIntensity: payload.mood ? payload.intensity : undefined,
        // A blend goes in mood_mix, which the route prefers over the single mood.
        moodMix: buildMix(payload.moods, payload.intensity) ?? undefined,
      })
      if (error) throw new Error(String(error.value))
      return data
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: DIARY_ENTRIES_QUERY_KEY })
      setContent('')
      setLastSavedTag(tag)
      // The entry is saved either way. When it went in without a vector the
      // writer is told now, instead of discovering it when search misses it.
      setIndexMissing(result?.indexed === false)
      toast.success(t('diary.saved'))
      onSaved?.()
    },
    onError: (err) => {
      toast.error(t(friendlyError(err, 'diary.saveFailed')))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ensureAuth()) return
    if (!content.trim()) return
    mutation.mutate({ content: content.trim(), tag, mood, intensity, moods: mood ? [mood, ...extraMoods] : [] })
  }

  /**
   * Build the missing vector on demand. Without consent this opens the consent
   * gate first, and accepting it already backfills every entry that has none;
   * with consent it runs the same backfill directly.
   */
  async function retryIndex() {
    setIndexing(true)
    try {
      const accepted = await ensureConsent()
      if (!accepted) return
      await indexAllMissing()
      setIndexMissing(false)
      toast.success(t('diary.indexStarted'))
    } catch {
      toast.error(t('diary.indexFailed'))
    } finally {
      setIndexing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="pa-sheet mb-6">
      <p className="pa-label">{t('diary.newPage')}</p>
      <h3 className="mb-4 font-serif text-2xl font-semibold text-pa-ink">
        {t('diary.prompt')}
      </h3>

      <textarea
        className="pa-field mb-4 min-h-[170px] resize-y"
        placeholder={t('diary.placeholder')}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        disabled={mutation.isPending}
      />

      <p className="pa-label mt-1">{t('diary.tagLabel')}</p>
      <p className="mb-2 text-xs text-pa-pencil">{t('diary.tagHint')}</p>
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TAGS.map((item) => (
          <button
            type="button"
            key={item.value}
            onClick={() => setTag(item.value)}
            aria-pressed={tag === item.value}
            className={`pa-tab justify-center py-2 ${tag === item.value ? 'pa-tab-active' : ''}`}
          >
            {t(item.labelKey)}
          </button>
        ))}
      </div>

      <p className="pa-label mt-1">{t('diary.moodLabel')}</p>
      <p className="mb-2 text-xs text-pa-pencil">{t('diary.moodHint')}</p>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t('diary.moodLabel')}>
        {MOODS.map((item) => (
          <button
            type="button"
            key={item.value}
            onClick={() => {
              const next = mood === item.value ? null : item.value
              setMood(next)
              setExtraMoods((prev) => prev.filter((value) => value !== next))
            }}
            aria-pressed={mood === item.value}
            className={`pa-tab justify-center py-2 ${mood === item.value ? 'pa-tab-active' : ''}`}
          >
            {t(item.labelKey)}
          </button>
        ))}
      </div>

      {mood ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="pa-label mb-0">{t('diary.intensityLabel')}</span>
          {LEVELS.map((level) => (
            <button
              type="button"
              key={level.value}
              onClick={() => setIntensity(level.value)}
              aria-pressed={intensity === level.value}
              className={`pa-tab px-3 py-1 text-sm ${intensity === level.value ? 'pa-tab-active' : ''}`}
            >
              {t(level.labelKey)}
            </button>
          ))}
        </div>
      ) : (
        <p className="mb-5 text-xs text-pa-pencil">{t('diary.moodNone')}</p>
      )}

      {mood && (
        <div className="mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="pa-btn pa-btn-ghost text-sm"
              aria-expanded={showExtra}
              onClick={() => {
                setShowExtra(!showExtra)
                if (showExtra) setExtraMoods([])
              }}
            >
              {showExtra ? t('diary.moodSecondDone') : t('diary.moodSecond')}
            </button>
            <span className="text-xs text-pa-pencil">
              {t('diary.moodMixCount', { count: extraMoods.length + 1 })}
            </span>
          </div>

          {showExtra && (
            <div className="mt-3">
              <p className="mb-2 text-xs text-pa-pencil">{t('diary.moodMixHint')}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t('diary.moodSecond')}>
                {MOODS.filter((item) => item.value !== mood).map((item) => {
                  const selected = extraMoods.includes(item.value)
                  const full = !selected && extraMoods.length >= MAX_MIX - 1
                  return (
                    <button
                      type="button"
                      key={item.value}
                      onClick={() =>
                        setExtraMoods((prev) =>
                          prev.includes(item.value)
                            ? prev.filter((value) => value !== item.value)
                            : prev.length >= MAX_MIX - 1
                              ? prev
                              : [...prev, item.value]
                        )
                      }
                      aria-pressed={selected}
                      disabled={full}
                      className={`pa-tab justify-center py-2 ${selected ? 'pa-tab-active' : ''} ${full ? 'opacity-40' : ''}`}
                    >
                      {t(item.labelKey)}
                    </button>
                  )
                })}
              </div>
              {preview.length > 1 && (
                <p className="mt-2 text-xs text-pa-pencil">
                  {t('diary.moodMixWeights')}:{' '}
                  {preview
                    .map((entry) => {
                      const key = moodLabelKey(entry.mood)
                      return `${key ? t(key) : entry.mood} ${Math.round(entry.w * 100)}%`
                    })
                    .join(' / ')}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <button type="submit" className="pa-btn pa-btn-ink w-full" disabled={mutation.isPending}>
        {mutation.isPending
          ? t('common.saving')
          : t('diary.saveInTag', { tag: t(TAGS.find((item) => item.value === tag)?.labelKey ?? 'diary.tagGeneral') })}
      </button>

      {lastSavedTag && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-pa-olive bg-pa-sticky px-4 py-3"
        >
          <span className="text-sm font-semibold text-pa-ink">
            {t('diary.savedTitle')} · #{t(TAGS.find((item) => item.value === lastSavedTag)?.labelKey ?? 'diary.tagGeneral')}
          </span>
          <Link href="/historyBoard" className="pa-btn pa-btn-ghost text-sm">
            {t('diary.viewAll')}
          </Link>
        </div>
      )}

      {lastSavedTag && indexMissing && (
        <div className="mt-3 border border-pa-rule bg-pa-page px-4 py-3">
          <p className="text-sm font-semibold text-pa-ink">{t('diary.indexMissing')}</p>
          <p className="mt-1 text-xs text-pa-pencil">{t('diary.indexHint')}</p>
          <button
            type="button"
            className="pa-btn pa-btn-ghost mt-2 text-sm"
            onClick={retryIndex}
            disabled={indexing}
          >
            {indexing ? t('common.loading') : t('diary.indexRetry')}
          </button>
        </div>
      )}
    </form>
  )
}
