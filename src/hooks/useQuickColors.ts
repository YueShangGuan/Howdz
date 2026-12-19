import { reactive } from 'vue'

export const MAX_RECENT_COLORS = 9
export const MAX_PINNED_COLORS = 9
export const QUICK_COLORS_STORAGE_KEY = 'howdz-quick-colors'

interface QuickColors {
  recent: string[]
  pinned: string[]
}

let colorProbe: HTMLElement | null = null

function getColorProbe() {
  if (!colorProbe) {
    colorProbe = document.createElement('span')
    colorProbe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;pointer-events:none'
  }
  if (!colorProbe.isConnected) document.body.appendChild(colorProbe)
  return colorProbe
}

// 将颜色转换为浏览器统一计算后的 rgb/rgba 值，便于判重及持久化
export function normalizeColor(value?: string | null) {
  if (typeof value !== 'string' || !value.trim()) return ''
  const input = value.trim()
  if (/^(currentcolor|inherit|initial|unset|revert)$/i.test(input) || /var\(/i.test(input)) return ''
  const probe = getColorProbe()
  probe.style.color = ''
  probe.style.color = input
  if (!probe.style.color) return ''
  return window.getComputedStyle(probe).color || ''
}

function sanitizeColors(values: unknown, max: number) {
  if (!Array.isArray(values)) return []
  const result: string[] = []
  for (const value of values) {
    const color = normalizeColor(value as string)
    if (!color || result.includes(color)) continue
    result.push(color)
    if (result.length >= max) break
  }
  return result
}

const storage = typeof location !== 'undefined' && location.href.includes('preview=')
  ? sessionStorage
  : localStorage

function loadQuickColors(): QuickColors {
  try {
    const saved = JSON.parse(storage.getItem(QUICK_COLORS_STORAGE_KEY) || '{}')
    return {
      recent: sanitizeColors(saved.recent, MAX_RECENT_COLORS),
      pinned: sanitizeColors(saved.pinned, MAX_PINNED_COLORS)
    }
  } catch {
    return { recent: [], pinned: [] }
  }
}

const quickColors = reactive<QuickColors>(loadQuickColors())

function persistQuickColors() {
  try {
    storage.setItem(QUICK_COLORS_STORAGE_KEY, JSON.stringify({
      recent: quickColors.recent,
      pinned: quickColors.pinned
    }))
  } catch {
    // localStorage 不可用时仍保留当前页面内的快捷颜色
  }
}

export function addRecentColor(value?: string | null) {
  const color = normalizeColor(value)
  if (!color) return
  const index = quickColors.recent.indexOf(color)
  if (index !== -1) quickColors.recent.splice(index, 1)
  quickColors.recent.unshift(color)
  if (quickColors.recent.length > MAX_RECENT_COLORS) {
    quickColors.recent.splice(MAX_RECENT_COLORS)
  }
  persistQuickColors()
}

export function addPinnedColor(value?: string | null) {
  const color = normalizeColor(value)
  if (!color || quickColors.pinned.includes(color)) return false
  if (quickColors.pinned.length >= MAX_PINNED_COLORS) return false
  quickColors.pinned.push(color)
  persistQuickColors()
  return true
}

export function removePinnedColor(value: string) {
  const index = quickColors.pinned.indexOf(value)
  if (index === -1) return
  quickColors.pinned.splice(index, 1)
  persistQuickColors()
}

export function useQuickColors() {
  return {
    quickColors,
    addRecentColor,
    addPinnedColor,
    removePinnedColor
  }
}
