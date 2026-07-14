import { type ExpectedChampionStatus, getPickCountsKey } from '@shared/shards/auto-select'
import { describe, expect, it } from 'vitest'

import { getRandomPickOrder, getShuffledBySeed } from './computed-state'

const isUsable = (champion: ExpectedChampionStatus) => champion.status === 'pickable'

function pickable(...ids: number[]): ExpectedChampionStatus[] {
  return ids.map((id) => ({ id, status: 'pickable' }))
}

const SENNA = 1
const GALIO = 2
const JANNA = 3

describe('getPickCountsKey', () => {
  it('falls back to the default position', () => {
    expect(getPickCountsKey('ranked', null)).toBe('ranked:default')
    expect(getPickCountsKey('ranked', 'middle')).toBe('ranked:middle')
  })
})

describe('getShuffledBySeed', () => {
  it('is stable for the same seed', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8]

    expect(getShuffledBySeed(items, 42)).toEqual(getShuffledBySeed(items, 42))
  })

  it('differs across seeds', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8]

    expect(getShuffledBySeed(items, 1)).not.toEqual(getShuffledBySeed(items, 2))
  })

  it('keeps every item and does not mutate the input', () => {
    const items = [1, 2, 3, 4, 5]

    expect(getShuffledBySeed(items, 7).toSorted()).toEqual(items)
    expect(items).toEqual([1, 2, 3, 4, 5])
  })
})

describe('getRandomPickOrder', () => {
  it('puts the least played champions first', () => {
    const expected = pickable(SENNA, GALIO, JANNA)
    const order = getRandomPickOrder(expected, 42, { [SENNA]: 2, [GALIO]: 1 })

    expect(order.map((c) => c.id)).toEqual([JANNA, GALIO, SENNA])
  })

  it('treats a never played champion as zero', () => {
    const expected = pickable(SENNA, JANNA)
    const order = getRandomPickOrder(expected, 42, { [SENNA]: 1 })

    expect(order[0].id).toBe(JANNA)
  })

  it('falls back to a more played champion when the least played one is unavailable', () => {
    // janna 未选用过，但被禁用；senna 和 galio 都为 1 次
    const expected: ExpectedChampionStatus[] = [
      { id: SENNA, status: 'pickable' },
      { id: GALIO, status: 'pickable' },
      { id: JANNA, status: 'banned' }
    ]

    const picked = getRandomPickOrder(expected, 42, { [SENNA]: 1, [GALIO]: 1 }).find(isUsable)

    expect([SENNA, GALIO]).toContain(picked?.id)
  })

  it('excludes the champion that got ahead after the fallback', () => {
    // 承接上一步：senna 被回退选用，次数变为 2
    const expected = pickable(SENNA, GALIO, JANNA)
    const order = getRandomPickOrder(expected, 42, { [SENNA]: 2, [GALIO]: 1, [JANNA]: 0 })

    expect(order[0].id).toBe(JANNA)
    expect(order.at(-1)?.id).toBe(SENNA)
  })

  it('is stable for the same seed so that the pick does not change mid champ select', () => {
    const expected = pickable(1, 2, 3, 4, 5)

    const first = getRandomPickOrder(expected, 123, {}).find(isUsable)
    const second = getRandomPickOrder(expected, 123, {}).find(isUsable)

    expect(first).toEqual(second)
  })

  it('randomizes among champions with the same count', () => {
    const expected = pickable(SENNA, GALIO, JANNA)

    const picked = new Set(
      Array.from(
        { length: 200 },
        (_, seed) => getRandomPickOrder(expected, seed, {}).find(isUsable)?.id
      )
    )

    expect(picked).toEqual(new Set([SENNA, GALIO, JANNA]))
  })

  it('keeps counts balanced over many games', () => {
    const counts: Record<number, number> = {}
    const expected = pickable(SENNA, GALIO, JANNA)

    for (let seed = 0; seed < 30; seed++) {
      const picked = getRandomPickOrder(expected, seed, counts).find(isUsable)!
      counts[picked.id] = (counts[picked.id] || 0) + 1
    }

    // 每次都在次数最少者中挑选，因此 30 局后三者应完全均等
    expect(counts).toEqual({ [SENNA]: 10, [GALIO]: 10, [JANNA]: 10 })
  })
})
