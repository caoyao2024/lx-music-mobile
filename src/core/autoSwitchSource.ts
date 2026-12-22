import { state as userApiState } from '@/store/userApi'
import settingState from '@/store/setting/state'
import { setApiSource } from '@/core/apiSource'

export interface SourceProbeResult {
  ok: boolean
  latencyMs?: number
  testedAt: number
}

const probeResults = new Map<string, SourceProbeResult>()
const probeListeners = new Set<() => void>()

let suppressAlertCount = 0
let speedTesting = false
let switchQueue: Promise<unknown> = Promise.resolve()

const notifyProbeListeners = () => {
  for (const listener of probeListeners) {
    try {
      listener()
    } catch {}
  }
}

export const isSuppressingUserApiAlert = () => suppressAlertCount > 0

export const isRunningSourceSpeedTest = () => speedTesting

export const getSourceProbeResult = (apiId: string): SourceProbeResult | undefined => probeResults.get(apiId)

export const recordSourceProbeResult = (apiId: string, ok: boolean, latencyMs?: number) => {
  probeResults.set(apiId, { ok, latencyMs, testedAt: Date.now() })
  notifyProbeListeners()
}

export const subscribeSourceProbe = (listener: () => void) => {
  probeListeners.add(listener)
  return () => {
    probeListeners.delete(listener)
  }
}

export const withSuppressedUserApiAlert = async<T>(fn: () => Promise<T>): Promise<T> => {
  suppressAlertCount++
  try {
    return await fn()
  } finally {
    suppressAlertCount = Math.max(0, suppressAlertCount - 1)
  }
}

export const runSerializedSourceSwitch = async<T>(task: () => Promise<T>): Promise<T> => {
  const prev = switchQueue
  let release!: () => void
  switchQueue = new Promise<void>(resolve => {
    release = resolve
  })
  await prev
  try {
    return await task()
  } finally {
    release()
  }
}

/**
 * 切换自定义源并等待初始化结果（带超时保护，绝不永久挂起）
 */
export const switchApiSourceAndWait = async(apiId: string, timeoutMs = 7000): Promise<boolean> => {
  return withSuppressedUserApiAlert(async() => {
    // 若上一次初始化尚未结束，先置为已结束以允许重建新的 apiInitPromise
    if (!global.lx.apiInitPromise[1]) {
      global.lx.apiInitPromise[2](false)
    }
    setApiSource(apiId)
    return new Promise<boolean>(resolve => {
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        if (!global.lx.apiInitPromise[1]) {
          global.lx.apiInitPromise[2](false)
        }
        resolve(false)
      }, timeoutMs)

      global.lx.apiInitPromise[0].then((ok) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        const hasQualities = Object.keys(global.lx.qualityList ?? {}).length > 0
        resolve(Boolean(ok) && hasQualities)
      }).catch(() => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(false)
      })
    })
  })
}

/**
 * 按测速优先级返回候选自定义源：
 * 1. 已测速可用且延迟最低者优先
 * 2. 尚未测速的自定义源次之
 * 3. 最近失败的自定义源排在最后（仍保留兜底重试机会）
 */
export const getAutoSwitchCandidates = (excludeIds: string[] = []): LX.UserApi.UserApiInfo[] => {
  const exclude = new Set(excludeIds)
  const list = userApiState.list.filter(api => !exclude.has(api.id))
  return [...list].sort((a, b) => {
    const ra = probeResults.get(a.id)
    const rb = probeResults.get(b.id)
    const rankA = ra ? (ra.ok ? 0 : 2) : 1
    const rankB = rb ? (rb.ok ? 0 : 2) : 1
    if (rankA !== rankB) return rankA - rankB
    if (rankA === 0 && ra?.latencyMs != null && rb?.latencyMs != null) {
      return ra.latencyMs - rb.latencyMs
    }
    return 0
  })
}

/**
 * 对所有已导入的自定义源依次初始化测速，记录耗时并自动切换到最快的可用源
 */
export const runUserApiSpeedTest = async(): Promise<{
  bestApiId: string | null
  bestApiName: string | null
  tested: number
  okCount: number
}> => {
  if (speedTesting) {
    return { bestApiId: null, bestApiName: null, tested: 0, okCount: 0 }
  }
  const apis = [...userApiState.list]
  if (!apis.length) {
    return { bestApiId: null, bestApiName: null, tested: 0, okCount: 0 }
  }

  speedTesting = true
  notifyProbeListeners()
  const originalApiId = settingState.setting['common.apiSource']

  try {
    return await runSerializedSourceSwitch(async() => {
      let bestApiId: string | null = null
      let bestApiName: string | null = null
      let bestLatency = Number.MAX_SAFE_INTEGER
      let okCount = 0

      for (const api of apis) {
        const start = Date.now()
        const ok = await switchApiSourceAndWait(api.id, 6500)
        const latencyMs = Math.max(1, Date.now() - start)
        recordSourceProbeResult(api.id, ok, ok ? latencyMs : undefined)
        if (ok) {
          okCount++
          if (latencyMs < bestLatency) {
            bestLatency = latencyMs
            bestApiId = api.id
            bestApiName = api.name
          }
        }
      }

      if (bestApiId) {
        await switchApiSourceAndWait(bestApiId, 6500)
      } else if (originalApiId) {
        await switchApiSourceAndWait(originalApiId, 5000)
      }

      return { bestApiId, bestApiName, tested: apis.length, okCount }
    })
  } finally {
    speedTesting = false
    notifyProbeListeners()
  }
}
