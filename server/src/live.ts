import type { ServerResponse } from 'node:http'

/** What changed, so a browser knows which data to fetch again. */
export type Topic = 'listings' | 'rescues' | 'requests' | 'messages' | 'notices'

/** Open event streams, grouped by user. */
export class Live {
  #streams = new Map<number, Set<ServerResponse>>()
  #beat = setInterval(() => this.#each((s) => s.write(': beat\n\n')), 25_000)

  constructor() {
    this.#beat.unref()
  }

  add(userId: number, stream: ServerResponse) {
    const mine = this.#streams.get(userId) ?? new Set()
    this.#streams.set(userId, mine.add(stream))
    stream.on('close', () => {
      mine.delete(stream)
      if (!mine.size && this.#streams.get(userId) === mine) this.#streams.delete(userId)
    })
  }

  tell(userIds: Iterable<number | null>, topic: Topic) {
    for (const id of new Set(userIds)) {
      if (id !== null) this.#streams.get(id)?.forEach((s) => s.write(`data: ${topic}\n\n`))
    }
  }

  tellAll(topic: Topic) {
    this.#each((s) => s.write(`data: ${topic}\n\n`))
  }

  drop(userId: number) {
    this.#streams.get(userId)?.forEach((s) => s.end())
  }

  close() {
    clearInterval(this.#beat)
    this.#each((s) => s.end())
  }

  #each(fn: (s: ServerResponse) => void) {
    for (const set of this.#streams.values()) set.forEach(fn)
  }
}
