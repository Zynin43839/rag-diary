'use client'

import { api, renderEntryImage } from '@/lib/api'
import { MOODS, LEVELS, moodLabelKey, levelLabelKey, mixOf } from '@/lib/moods'
import { DIARY_ENTRIES_QUERY_KEY, useDiaryEntries } from '@/lib/hooks/useDiary'
import { DiaryEntry } from '@/types/diary'
import { useToast } from '@/components/ui/toast'
import { useConfirm } from '@/components/ui/confirm'
import { friendlyError } from '@/lib/errors'
import { useI18n } from '@/lib/i18n'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useAuth } from '@/utils/auth-context'

export default function DiaryList() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [editTag, setEditTag] = useState('')
  // The mood is editable here too: the API has accepted it on PATCH since 25 Nov,
  // but until this existed a saved entry could never be repainted.
  const [editMood, setEditMood] = useState<string | null>(null)
  const [editIntensity, setEditIntensity] = useState<1 | 2 | 3>(2)
  // The mood the entry had when the editor opened. If the user leaves it alone the
  // stored blend is preserved; changing it flattens the entry to one feeling.
  const [editOriginalMood, setEditOriginalMood] = useState<string | null>(null)
  // One illustration at a time, keyed by entry, because each is ~80 KB.
  const [image, setImage] = useState<{ id: string; url: string; reroll: number } | null>(null)
  const [imageBusy, setImageBusy] = useState(false)
  const toast = useToast()
  const confirm = useConfirm()
  const { t, locale } = useI18n()

  const { data, isLoading, error } = useDiaryEntries()

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.notes({ id }).delete()
      if (error) throw new Error(String(error.value))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DIARY_ENTRIES_QUERY_KEY })
      toast.success(t('diary.deleted'))
    },
    onError: (err) => {
      toast.error(t(friendlyError(err, 'diary.deleteFailed')))
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, content, tag, mood, intensity, clearMix }: { id: string; content: string; tag: string; mood: string | null; intensity: number; clearMix: boolean }) => {
      // The server holds the consent record and decides whether the new text may
      // be embedded. Without it the old vector is dropped, because the text it
      // described no longer exists.
      const { data, error } = await api.notes({ id }).patch({
        content,
        tag,
        mood: mood ?? undefined,
        moodIntensity: mood ? intensity : undefined,
        // Only when the writer actually changed the mood: otherwise the stored
        // blend survives an edit to the text.
        ...(clearMix ? { moodMix: null } : {}),
      })
      if (error) throw new Error(String(error.value))
      return data
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: DIARY_ENTRIES_QUERY_KEY })
      setEditingId(null)
      toast.success(t('diary.edited'))
      // An edit can drop the vector (new text, no consent). Saying so beats
      // letting the entry quietly disappear from semantic search.
      if (result && 'indexed' in result && result.indexed === false) {
        toast.toast(t('diary.indexMissing'), 'info')
      }
    },
    onError: (err) => {
      toast.error(t(friendlyError(err, 'diary.editFailed')))
    },
  })

  const startEdit = (note: DiaryEntry) => {
    setEditingId(note.id)
    setEditContent(note.content)
    setEditTag(note.tag || '')
    setEditMood(note.mood ?? null)
    setEditOriginalMood(note.mood ?? null)
    setEditIntensity((note.mood_intensity as 1 | 2 | 3) ?? 2)
  }

  const saveEdit = (id: string) => {
    updateMutation.mutate({
      id,
      content: editContent,
      tag: editTag,
      mood: editMood,
      intensity: editIntensity,
      clearMix: editMood !== editOriginalMood,
    })
  }

  /**
   * Ask the server to paint this entry. The renderer lives on the API
   * (skia-canvas) and reads the stored mood, so an entry without one cannot be
   * painted: the server answers 400 and the toast says why.
   */
  const makeImage = async (id: string, reroll: number) => {
    setImageBusy(true)
    try {
      const url = await renderEntryImage(id, reroll)
      setImage((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { id, url, reroll }
      })
    } catch (err) {
      toast.error(t(friendlyError(err, 'diary.imageFailed')))
    } finally {
      setImageBusy(false)
    }
  }

  if (!user) {
    return (
      <div className="pa-sheet text-center text-pa-pencil">
        {t('diary.loginToView')}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="pa-sheet animate-pulse text-center text-pa-pencil">
        {t('common.loading')}
      </div>
    )
  }

  if (error) {
    return (
      <div className="border border-pa-clay bg-pa-page p-4 text-center font-semibold text-pa-clay">
        {t('diary.errorPrefix', { message: t(friendlyError(error, 'diary.loadError')) })}
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="pa-note text-center font-serif text-lg text-pa-ink">
        {t('diary.empty')}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="pa-label">{t('diary.pastPages')}</p>
        <h2 className="font-serif text-2xl font-semibold text-pa-ink">
          {t('diary.pastSubtitle')}
        </h2>
      </div>

      {data.map((note) => (
        <div key={note.id} className="pa-sheet pa-margin">
          {editingId === note.id ? (
            <div className="space-y-3">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="pa-field min-h-[110px] resize-y"
                rows={3}
              />
              <div>
                <p className="pa-label mb-2">{t('diary.moodLabel')}</p>
                <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {MOODS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setEditMood(editMood === item.value ? null : item.value)}
                      aria-pressed={editMood === item.value}
                      className={`pa-tab justify-center py-1.5 text-sm ${editMood === item.value ? 'pa-tab-active' : ''}`}
                    >
                      {t(item.labelKey)}
                    </button>
                  ))}
                </div>
                {editMood && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pa-label mb-0">{t('diary.intensityLabel')}</span>
                    {LEVELS.map((level) => (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => setEditIntensity(level.value)}
                        aria-pressed={editIntensity === level.value}
                        className={`pa-tab px-3 py-1 text-sm ${editIntensity === level.value ? 'pa-tab-active' : ''}`}
                      >
                        {t(level.labelKey)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="pa-btn pa-btn-stamp"
                  onClick={() => setEditingId(null)}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="pa-btn pa-btn-ink"
                  onClick={() => saveEdit(note.id)}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="whitespace-pre-wrap text-pa-ink">{note.content}</p>

              {image?.id === note.id && (
                <figure className="mt-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={t('diary.imageAlt')}
                    className="h-auto w-full border border-pa-rule"
                  />
                  <button
                    type="button"
                    className="pa-btn pa-btn-ghost mt-2 text-sm"
                    onClick={() => makeImage(note.id, image.reroll + 1)}
                    disabled={imageBusy}
                  >
                    {imageBusy ? t('common.loading') : t('diary.reroll')}
                  </button>
                </figure>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-pa-rule pt-3">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-pa-pencil">
                    {new Date(note.created_at).toLocaleString(locale === 'th' ? 'th-TH' : 'en-GB')}
                  </span>
                  {mixOf(note).map((m) => {
                    const key = moodLabelKey(m.mood)
                    if (!key) return null
                    return (
                      <span key={m.mood} className="border border-pa-olive bg-pa-sticky px-2 py-0.5 text-xs font-semibold text-pa-ink">
                        {t(key)} · {t(levelLabelKey(m.intensity))}
                      </span>
                    )
                  })}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="pa-btn pa-btn-ghost text-sm"
                    onClick={() => makeImage(note.id, 0)}
                    disabled={imageBusy || mixOf(note).length === 0}
                    title={mixOf(note).length ? undefined : t('diary.imageNeedsMood')}
                  >
                    {t('diary.makeImage')}
                  </button>
                  <button
                    type="button"
                    className="pa-btn pa-btn-stamp"
                    onClick={() => startEdit(note)}
                  >
                    {t('common.edit')}
                  </button>
                  <button
                    type="button"
                    className="pa-btn pa-btn-danger"
                    onClick={async () => {
                      const ok = await confirm({
                        title: t('diary.deleteTitle'),
                        message: t('diary.deleteMessage'),
                        confirmLabel: t('diary.deleteConfirm'),
                        cancelLabel: t('common.cancel'),
                        danger: true,
                      })
                      if (ok) deleteMutation.mutate(note.id)
                    }}
                  >
                    {t('common.delete')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}
