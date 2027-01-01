/** Optional wording help from a local Ollama model. Returns null when it is off or fails. */
export type Writer = (system: string, prompt: string) => Promise<string | null>

export function ollama(url: string | undefined, model: string): Writer {
  if (!url) return async () => null
  return async (system, prompt) => {
    try {
      const res = await fetch(new URL('/api/chat', url), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(30_000),
      })
      if (!res.ok) return null
      const data = (await res.json()) as { message?: { content?: string } }
      return data.message?.content?.trim() || null
    } catch {
      return null
    }
  }
}
