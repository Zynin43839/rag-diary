'use client'

import { useEffect, useRef, useState } from 'react'
import { api, renderRangeImage } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { useT } from '@/lib/i18n'
import { moodLabelKey } from '@/lib/moods'
import { friendlyError } from '@/lib/errors'

type MixItem = { mood: string; intensity: number; w: number }
type Summary = { from: string; to: string; days: number; entries: number; mix: MixItem[] }

function isoDay(offset: number): string {
  const day = new Date()
  day.setUTCDate(day.getUTCDate() + offset)
  return day.toISOString().slice(0, 10)
}

/**
 * The mood of a period rather than of one page.
 *
 * The window is read by the server, so the weighting rule lives in one place
 * (`server/src/lib/mood-range.ts`) and the browser never has to hold the whole
 * diary to answer "how did that fortnight feel".
 */
export default function MoodRange() {
  const [range, setRange] = useState({ from: '', to: '' })
  const { from, to } = range
  const [summary, setSummary] = useState<Summary | null>(null)
  const [reading, setReading] = useState(false)
  const [painting, setPainting] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [reroll, setReroll] = useState(0)

  const objectUrl = useRef<string | null>(null)
  const t = useT()
  const toast = useToast()

  // The default window is set after mount so the server and client markup agree.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRange({ from: isoDay(-6), to: isoDay(0) })
  }, [])

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    }
  }, [])

  function clearImage() {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current)
      objectUrl.current = null
    }
    setImageUrl(null)
  }

  async function readWindow() {
    if (!from || !to || reading) return
    setReading(true)
    clearImage()
    try {
      // Eden's client is cast to `any` at the boundary in lib/api.ts, so the
      // response shape is narrowed here instead of being inferred.
      const { data, error } = await api.moods.range.post({ from, to })
      if (error) throw new Error(String(error.value))
      // Eden decodes a response field that looks like a date into a Date object,
      // so the window is taken from the inputs that were sent, not from the echo.
      // Without this the image request carries `2026-12-04T00:00:00.000Z` and the
      // API rejects it against the YYYY-MM-DD pattern.
      setSummary({ ...(data as Summary), from, to })
      setReroll(0)
    } catch (err) {
      setSummary(null)
      toast.error(t(friendlyError(err, 'moodRange.failed')))
    } finally {
      setReading(false)
    }
  }

  async function paint(nextReroll: number) {
    if (!summary || painting) return
    setPainting(true)
    try {
      const url = await renderRangeImage(summary.from, summary.to, nextReroll)
      clearImage()
      objectUrl.current = url
      setImageUrl(url)
      setReroll(nextReroll)
    } catch (err) {
      toast.error(t(friendlyError(err, 'moodRange.imageFailed')))
    } finally {
      setPainting(false)
    }
  }

  return (
    <section className="pa-sheet mb-6" aria-labelledby="mood-range-title">
      <p className="pa-label" id="mood-range-title">
        {t('moodRange.title')}
      </p>
      <p className="mb-3 text-xs text-pa-pencil">{t('moodRange.hint')}</p>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="pa-label mb-1 block">{t('moodRange.from')}</span>
          <input
            type="date"
            className="pa-field"
            value={from}
            max={to || undefined}
            onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))}
          />
        </label>
        <label className="text-sm">
          <span className="pa-label mb-1 block">{t('moodRange.to')}</span>
          <input
            type="date"
            className="pa-field"
            value={to}
            min={from || undefined}
            onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))}
          />
        </label>
        <button
          type="button"
          className="pa-btn pa-btn-ink"
          onClick={readWindow}
          disabled={reading || !from || !to}
        >
          {reading ? t('common.loading') : t('moodRange.summary')}
        </button>
      </div>

      {summary ? (
        <div className="mt-4 border-t border-pa-rule pt-4">
          {summary.mix.length === 0 ? (
            <p className="text-sm text-pa-pencil">{t('moodRange.empty')}</p>
          ) : (
            <>
              <p className="text-sm text-pa-pencil">
                {t('moodRange.count', { days: summary.days, entries: summary.entries })}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {summary.mix.map((item) => {
                  const key = moodLabelKey(item.mood)
                  return (
                    <li
                      key={item.mood}
                      className="border border-pa-rule bg-pa-sticky px-2 py-1 text-sm text-pa-ink"
                    >
                      {key ? t(key) : item.mood} · {Math.round(item.w * 100)}%
                    </li>
                  )
                })}
              </ul>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="pa-btn pa-btn-ink text-sm"
                  onClick={() => paint(0)}
                  disabled={painting}
                >
                  {painting ? t('common.loading') : t('moodRange.paint')}
                </button>
                {imageUrl ? (
                  <button
                    type="button"
                    className="pa-btn pa-btn-ghost text-sm"
                    onClick={() => paint(reroll + 1)}
                    disabled={painting}
                  >
                    {t('moodRange.reroll')}
                  </button>
                ) : null}
              </div>

              {imageUrl ? (
                <figure className="mt-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={t('diary.imageAlt')}
                    className="h-auto w-full max-w-xl border border-pa-rule"
                  />
                </figure>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </section>
  )
}
