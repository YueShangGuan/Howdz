<template>
  <div v-if="tabList && tabList.length > 1 && showTabSwitchBtn" class="tab-carousel-wrapper">
    <div
      v-for="item in tabList"
      :key="item.id"
      :class="[showTabSwitchBtn === 2 ? 'item2' : 'item', item.selected && 'selected']"
      :title="item.name"
      @click="handleSelected(item)"
    >
      {{ showTabSwitchBtn === 2 ? item.name : '' }}
    </div>
  </div>
  <div 
    v-if="tabList && tabList.length > 1 && showTabSwitchBtn === 2" 
    class="active-block" 
    :style="`left: ${activeBlockInfo.left}px; top: ${activeBlockInfo.top}px; width: ${activeBlockInfo.width}px; height: ${activeBlockInfo.height}px`"
  />
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch, nextTick } from 'vue'
import { useStore } from '@/store'
import { initSwipe } from '@/utils/swipe'
import { playTabSwitchAnimation } from '@/utils/tab-switch-animation'
const store = useStore()
const tabList = computed(() => store.tabList)
const showTabSwitchBtn = computed(() => store.showTabSwitchBtn)
const enableKeydownSwitchTab = computed(() => store.enableKeydownSwitchTab)
const enableWheelSwitchTab = computed(() => store.enableWheelSwitchTab)

const handleSelected = (item: any) => {
  if (item.selected) return
  store.updateTabSelected(item.id)
}

const keydownEvent = (e: KeyboardEvent) => {
  if (
    !store.isLock ||
    document.querySelector('input:focus') ||
    document.querySelector('textarea:focus') ||
    document.querySelector('.ProseMirror-focused') ||
    document.querySelector('.action-popover')
  ) {
    return
  }
  if (['ArrowDown', 'ArrowRight'].includes(e.key)) {
    handleTabOrder('next')
  } else if (['ArrowUp', 'ArrowLeft'].includes(e.key)) {
    handleTabOrder('prev')
  }
}

const handleTabOrder = (type: 'prev' | 'next') => {
  const index = tabList.value.findIndex((item: any) => item.selected)
  let next
  if (type === 'prev') {
    next = index === 0 ? tabList.value.length - 1 : index - 1
  } else {
    next = index === tabList.value.length - 1 ? 0 : index + 1
  }
  const nextId = tabList.value[next].id
  store.updateTabSelected(nextId)
}

const switchTabByWheel = (type: 'prev' | 'next') => {
  handleTabOrder(type)
  playTabSwitchAnimation(type)
}

const isEditableElement = (el: Element | null) => {
  return !!el?.closest('input, textarea, select, [contenteditable="true"], .ProseMirror-focused')
}

const canScrollableAncestorMove = (target: EventTarget | null, deltaY: number) => {
  let el = target instanceof Element ? target : null
  const root = (document.scrollingElement || document.documentElement) as HTMLElement
  while (el && el !== document.body && el !== document.documentElement && el !== root) {
    const overflowY = window.getComputedStyle(el).overflowY
    if (/(auto|scroll|overlay)/.test(overflowY)) {
      const maxScroll = el.scrollHeight - el.clientHeight
      if (maxScroll > 1) {
        if (deltaY > 0 && el.scrollTop < maxScroll - 1) return true
        if (deltaY < 0 && el.scrollTop > 1) return true
      }
    }
    el = el.parentElement
  }
  return false
}

const WHEEL_SWITCH_LOCK_TIME = 400
let wheelSwitching = false
let wheelUnlockTimer: number | undefined
const releaseWheelSwitch = () => {
  wheelSwitching = false
  wheelUnlockTimer = undefined
}
const lockWheelSwitch = () => {
  wheelSwitching = true
  if (wheelUnlockTimer) window.clearTimeout(wheelUnlockTimer)
  wheelUnlockTimer = window.setTimeout(releaseWheelSwitch, WHEEL_SWITCH_LOCK_TIME)
}

const wheelEvent = (e: WheelEvent) => {
  if (wheelSwitching) {
    e.preventDefault()
    lockWheelSwitch()
    return
  }
  if (!enableWheelSwitchTab.value || !store.isLock) return
  if (!tabList.value || tabList.value.length <= 1) return
  if (e.ctrlKey || e.metaKey || e.shiftKey) return
  if (!e.deltaY || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
  if (document.querySelector('.easy-dialog-main, .action-popover')) return
  if (e.target instanceof Element && e.target.closest('.el-overlay, .el-popper, .__menu__wrapper, .el-message-box')) return
  if (isEditableElement(document.activeElement)) return
  if (canScrollableAncestorMove(e.target, e.deltaY)) return

  const root = (document.scrollingElement || document.documentElement) as HTMLElement
  const hasPageScroll = root.scrollHeight - root.clientHeight > 1
  const atTop = root.scrollTop <= 1
  const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 1
  if (e.deltaY > 0) {
    if (hasPageScroll && !atBottom) return
    e.preventDefault()
    switchTabByWheel('next')
  } else {
    if (hasPageScroll && !atTop) return
    e.preventDefault()
    switchTabByWheel('prev')
  }
  lockWheelSwitch()
  window.scrollTo(0, 0)
}

const activeBlockInfo = ref({ width: 0, height: 0, left: window.innerWidth / 2, top: window.innerHeight })
const activeSelectedIdx = computed(() => store.tabList.findIndex(i => i.selected))
const handleActiveBlockMove = async () => {
  await nextTick()
  if (~activeSelectedIdx.value && showTabSwitchBtn.value === 2) {
    const el = document.querySelector('.tab-carousel-wrapper .item2.selected')
    if (el) {
      const { width, height, left, top } = el.getBoundingClientRect()
      activeBlockInfo.value = { width: width + 16, height: height + 8, left: left - 8, top: top - 4 }
    }
  }
}
watch(() => [activeSelectedIdx.value, showTabSwitchBtn.value], () => {
  handleActiveBlockMove()
}, {
  immediate: true
})

onMounted(() => {
  window.addEventListener('wheel', wheelEvent, { passive: false })
  if (tabList.value && tabList.value.length > 1 && enableKeydownSwitchTab.value) {
    document.addEventListener('keydown', keydownEvent)
    window.addEventListener('resize', handleActiveBlockMove)
    if (store.isMobile) {
      initSwipe({
        el: document.body,
        threshold: 50,
        callbacks: {
          left: () => {
            handleTabOrder('next')
          },
          right: () => {
            handleTabOrder('prev')
          }
        }
      })
    }
  }
})
onUnmounted(() => {
  window.removeEventListener('wheel', wheelEvent)
  if (wheelUnlockTimer) window.clearTimeout(wheelUnlockTimer)
  document.removeEventListener('keydown', keydownEvent)
  window.removeEventListener('resize', handleActiveBlockMove)
})
</script>
<style lang='scss' scoped>
.tab-carousel-wrapper {
  position: fixed;
  // width: 300px;
  height: 20px;
  bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  .item {
    width: 12px;
    height: 12px;
    border-radius: 6px;
    border: 1px solid rgba($color-white, 0.9);
    background: rgba($color-grey4, 0.9);
    margin: 0 5px;
    cursor: pointer;
    transition: all 0.4s ease-in-out;
    &:not(.selected):hover {
      background: rgba($color-grey5, 0.9);
    }
    &.selected {
      width: 40px;
      background: rgba($color-white, 0.9);
      cursor: default;
    }
  }
  .item2 {
    font-size: 12px;
    color: #eee;
    margin: 0 12px;
    cursor: pointer;
  }
}
.active-block {
  position: fixed;
  top: 100%;
  left: 50%;
  width: 0;
  height: 0;
  background: rgba(255,255,255,0.2);
  border-radius: 4px;
  backdrop-filter: blur(10px);
  transition: all 0.4s ease-in-out;
  z-index: 9998;
}
</style>
