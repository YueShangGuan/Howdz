import { nextTick } from 'vue'

export type TabSwitchDirection = 'prev' | 'next'

const TAB_CONTENT_SELECTORS = ['.grid-wrapper', '.affix-wrapper .affix-item']
const ANIMATION_DURATION = 400
const ANIMATION_OFFSET = 48
const ANIMATION_EASING = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'

let runningAnimations: Animation[] = []

const getTabContentElements = () => {
  const elements: HTMLElement[] = []
  TAB_CONTENT_SELECTORS.forEach(selector => {
    document.querySelectorAll<HTMLElement>(selector).forEach(el => elements.push(el))
  })
  return elements
}

/**
 * 页签切换后，让新页签的内容按切换方向左右滑入并淡入
 */
export const playTabSwitchAnimation = async (direction: TabSwitchDirection) => {
  await nextTick()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  runningAnimations.forEach(animation => animation.cancel())
  runningAnimations = []

  const offset = direction === 'next' ? ANIMATION_OFFSET : -ANIMATION_OFFSET
  getTabContentElements().forEach(el => {
    if (typeof el.animate !== 'function') return
    const animation = el.animate(
      [
        { opacity: 0, transform: `translate3d(${offset}px, 0, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' }
      ],
      {
        duration: ANIMATION_DURATION,
        easing: ANIMATION_EASING
      }
    )
    runningAnimations.push(animation)
  })
}
