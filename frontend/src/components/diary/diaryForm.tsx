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
import { MOODS, LEVELS, buildMix } from '@/lib/moods'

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
  // A second feeling is optional. One mood paints in that family's hue; two blend
  // two families, which is what makes the painting read as more than one colour.
  const [secondMood, setSecondMood] = useState<string | null>(null)
  const [showSecond, setShowSecond] = useState(false)
  const [lastSavedTag, setLastSavedTag] = useState<string | null>(null)
  const [indexMissing, setIndexMissing] = useState(false)
  const [indexing, setIndexing] = useState(false)
  const queryClient = useQueryClient()
  const ensureAuth = useRequireAuth()
  const ensureConsent = useAiConsent()
  const toast = useToast()
  const t = useT()

  const mutation = useMutation({
    mutationFn: async (payload: { content: string; tag: string; mood: string | null; intensity: number; secondMood: string | null }) => {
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
        moodMix: buildMix(payload.mood, payload.secondMood, payload.intensity) ?? undefined,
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
    mutation.mutate({ content: content.trim(), tag, mood, intensity, secondMood })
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
            onClick={() => setMood(mood === item.value ? null : item.value)}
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
          <button
            type="button"
            className="pa-btn pa-btn-ghost text-sm"
            onClick={() => {
              setShowSecond(!showSecond)
              if (showSecond) setSecondMood(null)
            }}
          >
            {showSecond ? t('diary.moodSecondDone') : t('diary.moodSecond')}
          </button>

          {showSecond && (
            <div className="mt-3">
              <p className="mb-2 text-xs text-pa-pencil">{t('diary.moodMixHint')}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t('diary.moodSecond')}>
                {MOODS.filter((item) => item.value !== mood).map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    onClick={() => setSecondMood(secondMood === item.value ? null : item.value)}
                    aria-pressed={secondMood === item.value}
                    className={`pa-tab justify-center py-2 ${secondMood === item.value ? 'pa-tab-active' : ''}`}
                  >
                    {t(item.labelKey)}
                  </button>
                ))}
              </div>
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
