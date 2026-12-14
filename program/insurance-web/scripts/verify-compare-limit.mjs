/**
 * 产品对比数量口径回归检查（无需构建、无需后端）
 *
 * 运行：node scripts/verify-compare-limit.mjs
 * 要求：Node.js >= 22.18（依赖内置 TS 类型擦除，直接 import 源码里的 .ts）
 * 覆盖：
 *   1) 共享常量的档位矩阵（免费/未登录/过期、VIP、SVIP、越界等级）
 *   2) 四个前端入口是否都指向同一来源（静态断言，防止再出现第二份硬编码）
 *   3) 后端配置与代码是否与 A 口径一致（2/5/8），以及是否仍保留游客可访问
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { COMPARE_LIMITS, MAX_COMPARE_LIMIT, resolveCompareLimit, resolveMemberLevel } from '../src/config/membership.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const webRoot = resolve(__dirname, '..')
const repoRoot = resolve(webRoot, '../..')

let failures = 0
const results = []

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push({ name, ok, actual, expected })
  if (!ok) failures++
}

function checkTrue(name, cond, detail = '') {
  results.push({ name, ok: !!cond, actual: cond ? 'ok' : detail || 'false', expected: 'true' })
  if (!cond) failures++
}

function read(rel) {
  return readFileSync(resolve(repoRoot, rel), 'utf8')
}

// ---------- 1. 档位矩阵 ----------
console.log('\n[1] 共享常量矩阵（src/config/membership.ts）')
const cases = [
  // [说明, isVip, vipLevel, 期望等级, 期望上限]
  ['未登录（isVip=false, level=0）', false, 0, 'free', 2],
  ['免费但残留 level=1（如刚过期）', false, 1, 'free', 2],
  ['免费但残留 level=2', false, 2, 'free', 2],
  ['VIP', true, 1, 'vip', 5],
  ['SVIP', true, 2, 'svip', 8],
  ['异常高等级（>=3）按 SVIP 处理', true, 3, 'svip', 8]
]
for (const [desc, isVip, level, expLevel, expLimit] of cases) {
  check(`${desc} → 等级`, resolveMemberLevel(isVip, level), expLevel)
  check(`${desc} → 上限`, resolveCompareLimit(isVip, level), expLimit)
}
check('COMPARE_LIMITS 字面值', COMPARE_LIMITS, { free: 2, vip: 5, svip: 8 })
check('MAX_COMPARE_LIMIT', MAX_COMPARE_LIMIT, 8)

// ---------- 2. 前端单一来源 ----------
console.log('[2] 前端入口是否指向同一来源')
const usePermission = read('program/insurance-web/src/composables/usePermission.ts')
const comparePage = read('program/insurance-web/src/views/compare/ComparePage.vue')
const productList = read('program/insurance-web/src/views/product/ProductList.vue')
const compareStore = read('program/insurance-web/src/stores/compareStore.ts')
const vipPage = read('program/insurance-web/src/views/vip/VipPurchase.vue')

checkTrue('usePermission 引用 @/config/membership', usePermission.includes("@/config/membership"))
checkTrue('usePermission 不再含本地 3/5/8 分支', !/return 8|return 5|return 3/.test(usePermission))
checkTrue('ComparePage 引用 usePermission', comparePage.includes('usePermission()'))
checkTrue('ComparePage 无本地 maxCompareCount 定义', !/const maxCompareCount = computed/.test(comparePage))
checkTrue('ProductList 引用 usePermission', productList.includes('usePermission()'))
checkTrue('ProductList 无本地 maxFree/maxVip/maxSvip', !/maxFree|maxVip|maxSvip/.test(productList))
checkTrue('ProductList VIP 弹窗文案已参数化', productList.includes('COMPARE_LIMITS.free'))
checkTrue('compareStore 从配置取上限', compareStore.includes("@/config/membership"))
checkTrue('compareStore 无 MAX_COMPARE_COUNT = 8', !/MAX_COMPARE_COUNT\s*=\s*8/.test(compareStore))
checkTrue('售价页对比数量已参数化', vipPage.includes('COMPARE_LIMITS.svip'))

const mpPermission = read('program/insurance-mp/utils/permission.ts')
const mpList = read('program/insurance-mp/pages/product/list/list.ts')
const mpBar = read('program/insurance-mp/components/compare-bar/compare-bar.ts')
checkTrue('小程序 free=2', /free:[\s\S]{0,80}compareLimit:\s*2/.test(mpPermission))
checkTrue('小程序 vip=5', /vip:[\s\S]{0,80}compareLimit:\s*5/.test(mpPermission))
checkTrue('小程序 svip=8', /svip:[\s\S]{0,80}compareLimit:\s*8/.test(mpPermission))
checkTrue('小程序列表页初始值取配置', mpList.includes('MEMBER_LEVEL_CONFIG.free.compareLimit'))
checkTrue('小程序对比栏默认值取配置', mpBar.includes('MEMBER_LEVEL_CONFIG.free.compareLimit'))

// ---------- 3. 后端口径 ----------
console.log('[3] 后端配置与校验')
const props = read('program/insurance-backend/insurance-api/src/main/java/com/insurance/api/compare/config/CompareLimitProperties.java')
const resolver = read('program/insurance-backend/insurance-api/src/main/java/com/insurance/api/compare/service/CompareLimitResolver.java')
const impl = read('program/insurance-backend/insurance-api/src/main/java/com/insurance/api/compare/service/impl/CompareServiceImpl.java')
const yml = read('program/insurance-backend/insurance-api/src/main/resources/application.yml')
const security = read('program/insurance-backend/insurance-framework/src/main/java/com/insurance/framework/security/SecurityConfig.java')

checkTrue('Properties 默认 free=2', /private int free = 2;/.test(props))
checkTrue('Properties 默认 vip=5', /private int vip = 5;/.test(props))
checkTrue('Properties 默认 svip=8', /private int svip = 8;/.test(props))
check('yml insurance.compare.free', (yml.match(/free:\s*\$\{COMPARE_LIMIT_FREE:(\d+)\}/) || [])[1], '2')
check('yml insurance.compare.vip', (yml.match(/vip:\s*\$\{COMPARE_LIMIT_VIP:(\d+)\}/) || [])[1], '5')
check('yml insurance.compare.svip', (yml.match(/svip:\s*\$\{COMPARE_LIMIT_SVIP:(\d+)\}/) || [])[1], '8')
checkTrue('CompareServiceImpl 无 size() > 5 硬编码', !/size\(\)\s*>\s*5/.test(impl))
check('CompareServiceImpl 调用校验次数', (impl.match(/validateCompareSize\(productIds\)/g) || []).length, 3)
checkTrue('Resolver 按过期时间降级', resolver.includes('isAfter(LocalDateTime.now())'))
checkTrue('Resolver 等级上限收敛到 2', resolver.includes('Math.min(memberLevel, 2)'))
checkTrue('对比接口仍允许游客访问（permitAll 保留）', security.includes('"/api/v1/compare/**"'))

// ---------- 输出 ----------
console.log('')
for (const r of results) {
  if (r.ok) {
    console.log(`  ✅ ${r.name}`)
  } else {
    console.log(`  ❌ ${r.name}  → 实际: ${JSON.stringify(r.actual)}  期望: ${JSON.stringify(r.expected)}`)
  }
}
console.log(`\n共 ${results.length} 项，失败 ${failures} 项`)
process.exit(failures === 0 ? 0 : 1)
