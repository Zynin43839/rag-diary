import { treaty } from '@elysiajs/eden'
import { refreshAccessToken } from './session'
import { API_BASE_URL } from './config'

export { API_BASE_URL }

/**
 * The session cookie is the only credential now, so every call must include
 * it. A single 401 triggers one refresh and one retry; the refresh call itself
 * uses plain fetch, so this can never loop.
 */
const authFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const send = () => fetch(input, { ...init, credentials: 'include' })

  let res = await send()
  if (res.status === 401 && (await refreshAccessToken())) {
    res = await send()
  }
  return res
}

// The API is deployed as a separate Vercel project, so the server's type-only
// import would fall outside this build. The client stays runtime-correct and
// the call sites narrow their own result shapes.
// Eden's fetcher and treaty generics need the server's types, which are not
// importable from this build, so the boundary is cast once, here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const api = treaty(API_BASE_URL, { fetcher: authFetch } as any) as any

export async function postChatPlainText(query: string): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'text/plain',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText?.trim() || `Chat failed (${res.status})`)
  }
  return res.text()
}

/**
 * Render the illustration for one entry and return it as an object URL.
 *
 * The route answers binary JPEG with an ETag, so it cannot go through the Eden
 * treaty client (which parses JSON). `reroll` asks the server for a different
 * seed of the same mood; the caller revokes the URL when it is replaced.
 */
export async function renderEntryImage(id: string, reroll = 0): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/notes/${id}/image`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reroll }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText)
    throw new Error(text?.trim() || `Image failed (${res.status})`)
  }
  return URL.createObjectURL(await res.blob())
}

/**
 * Paint a whole date range.
 *
 * Same shape as a single entry's image (binary JPEG with an ETag), but the
 * window replaces the entry id. `reroll` asks for another seed of the same
 * blend; the caller revokes the URL when it is replaced.
 */
export async function renderRangeImage(from: string, to: string, reroll = 0): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/moods/range/image`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, reroll }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText)
    throw new Error(text?.trim() || `Image failed (${res.status})`)
  }
  return URL.createObjectURL(await res.blob())
}

export const ragApi = {
  search: {
    semantic: (query: string, threshold?: number, limit?: number) =>
      api.search.semantic.post({ query, threshold, limit }),
  },
}

/**
 * Fill in embeddings for entries written before the user opted in.
 *
 * Entries saved without consent carry no vector, so semantic search cannot see
 * them. Runs a few batches at a time because the server caps the batch and the
 * rate; a large album finishes over several visits rather than in one request.
 */
export async function indexAllMissing(): Promise<number> {
  let total = 0
  for (let round = 0; round < 5; round++) {
    const res = await fetch(`${API_BASE_URL}/ai/index`, {
      method: 'POST',
      credentials: 'include',
    })
    if (!res.ok) break
    const body = (await res.json().catch(() => null)) as
      | { indexed?: number; remaining?: number }
      | null
    total += body?.indexed ?? 0
    if (!body?.remaining) break
  }
  return total
}
