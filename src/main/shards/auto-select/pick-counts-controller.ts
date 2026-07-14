import { comparer } from 'mobx'

import type { AutoSelectMainContext } from './context'

/**
 * 维护随机选用的次数
 *
 * 仅在对局真正开始后计入，因此秒退不会消耗次数
 */
export class AutoSelectPickCountsController {
  constructor(private readonly _context: AutoSelectMainContext) {}

  watch() {
    this._watchChampSelectStart()
    this._watchPendingPick()
    this._watchGameStart()
  }

  private _watchChampSelectStart() {
    const { mobxUtils, state } = this._context

    mobxUtils.reaction(
      () => state.inChampSelect,
      (inChampSelect) => {
        if (inChampSelect) {
          state.setPickShuffleSeed(Math.floor(Math.random() * 0xffffffff))
          state.setPendingPick(null)
        }
      },
      { fireImmediately: true }
    )
  }

  /**
   * 记录本次英雄选择最终确定的英雄
   *
   * 取自 session，因此交换英雄后仍然准确
   */
  private _watchPendingPick() {
    const { mobxUtils, state } = this._context

    mobxUtils.reaction(
      () => [state.currentSessionChampionId, state.pickCountsKey, state.activeGroupConfig] as const,
      ([championId, countsKey, groupConfig]) => {
        if (!state.inChampSelect || !countsKey || !groupConfig?.pick.randomPick || !championId) {
          return
        }

        const champions = groupConfig.pick.champions[state.assignedPosition || 'default'] || []

        // 不在候选列表中的英雄不计入次数
        if (!champions.includes(championId)) {
          state.setPendingPick(null)
          return
        }

        state.setPendingPick({ countsKey, championId })
      },
      { equals: comparer.shallow }
    )
  }

  private _watchGameStart() {
    const { leagueClient, logger, mobxUtils, state } = this._context

    mobxUtils.reaction(
      () => leagueClient.data.gameflow.phase,
      (phase) => {
        if (phase !== 'InProgress' || !state.pendingPick) {
          return
        }

        const { countsKey, championId } = state.pendingPick
        state.setPendingPick(null)

        this._commit(countsKey, championId).catch((error) =>
          logger.warn(`Failed to count random pick of ${countsKey}`, error)
        )
      }
    )
  }

  private async _commit(countsKey: string, championId: number) {
    const { logger, settings, settingService } = this._context

    const previous = settings.pickCounts[countsKey] || {}
    const next = { ...previous, [championId]: (previous[championId] || 0) + 1 }

    settings.setPickCounts(countsKey, next)
    await settingService.set('pickCounts', settings.pickCounts)

    logger.info(
      `Counted random pick ${championId} of ${countsKey}, now played ${next[championId]}x`
    )
  }
}
