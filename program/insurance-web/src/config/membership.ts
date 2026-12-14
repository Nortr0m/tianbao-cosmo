/**
 * 会员权益唯一来源：产品对比数量上限。
 *
 * 与后端 `insurance.compare.*`（CompareLimitProperties）保持一致；
 * 小程序端见 `program/insurance-mp/utils/permission.ts` 的 MEMBER_LEVEL_CONFIG。
 *
 * 变更口径时只改这里，不要在页面里再写 3/5/8 之类的字面量。
 */

export type MemberLevel = 'free' | 'vip' | 'svip'

/** 各会员等级可对比的产品数量 */
export const COMPARE_LIMITS: Record<MemberLevel, number> = {
  free: 2,
  vip: 5,
  svip: 8
}

/** 全站上限（用于 store 层截断，不代表当前用户可用数量） */
export const MAX_COMPARE_LIMIT = Math.max(...Object.values(COMPARE_LIMITS))

/**
 * 解析当前会员等级。
 * 未登录、会员过期时 userStore.isVip 均为 false，因此统一归入 free。
 */
export function resolveMemberLevel(isVip: boolean, vipLevel: number): MemberLevel {
  if (!isVip) return 'free'
  return vipLevel >= 2 ? 'svip' : 'vip'
}

/** 解析当前用户可对比的产品数量 */
export function resolveCompareLimit(isVip: boolean, vipLevel: number): number {
  return COMPARE_LIMITS[resolveMemberLevel(isVip, vipLevel)]
}
