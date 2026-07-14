export type AutoPickBanStrategy = 'just-show' | 'show-and-lock-in' | 'lock-in-immediately'

export interface PositionChampion {
  default: number[]
  top: number[]
  jungle: number[]
  middle: number[]
  bottom: number[]
  utility: number[]
  [key: string]: number[]
}

export interface PickChampionConfig {
  enabled: boolean
  champions: PositionChampion
  delaySeconds: number
  ignoreIntent: boolean
  strategy: AutoPickBanStrategy
  showIntent: boolean
  randomPick: boolean

  // bench mode only
  benchSelectFirstAvailableChampion: boolean
  benchSwapAccumulatedDelaySeconds: number
  benchHandleTradeEnabled: boolean
}

export interface BanChampionConfig {
  enabled: boolean
  champions: PositionChampion
  strategy: AutoPickBanStrategy
  delaySeconds: number
}

export interface DelayedBanPick {
  isPickIntent: boolean
  completed: boolean
  championId: number
  delayMs: number
  startAt: number
  finishAt: number
}

export interface DelayedBenchSwap {
  championId: number
  delayMs: number
  startAt: number
  finishAt: number
}

export interface DelayedChampionSwap {
  action: 'accept' | 'decline'
  tradeId: number
  delayMs: number
  startAt: number
  finishAt: number
  requesterChampionId: number
}

export interface ExpectedChampionStatus {
  id: number
  status: string
}

export function getPickCountsKey(groupId: string, assignedPosition: string | null) {
  return `${groupId}:${assignedPosition || 'default'}`
}

/** 英雄 id -> 已选用次数 */
export type PickCounts = Record<number, number>
