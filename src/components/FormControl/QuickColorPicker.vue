<template>
  <el-color-picker
    ref="pickerRef"
    v-bind="$attrs"
    :model-value="modelValue"
    :popper-class="fullPopperClass"
    @update:model-value="handleUpdateModelValue"
    @change="handlePickerChange"
    @active-change="handleActiveChange"
  />
  <Teleport
    v-if="teleportTarget"
    :to="teleportTarget"
  >
    <div class="quick-color-palette">
      <div class="quick-color-row">
        <span class="quick-color-label">{{ t('最近使用') }}</span>
        <div class="quick-color-list">
          <span v-if="!quickColors.recent.length" class="quick-color-empty">
            {{ t('暂无最近使用颜色') }}
          </span>
          <div
            v-for="color in quickColors.recent"
            :key="'recent-' + color"
            class="quick-color-item"
          >
            <button
              type="button"
              class="quick-color-swatch"
              :class="{ 'is-selected': color === activeColor }"
              :style="{ '--quick-color': color }"
              :title="color"
              :aria-label="`${t('使用颜色')} ${color}`"
              @click="chooseColor(color)"
            >
              <span class="quick-color-fill" />
            </button>
          </div>
        </div>
      </div>
      <div class="quick-color-row">
        <span class="quick-color-label">{{ t('固定颜色') }}</span>
        <div class="quick-color-list">
          <span v-if="!quickColors.pinned.length" class="quick-color-empty">
            {{ t('暂无固定颜色') }}
          </span>
          <div
            v-for="color in quickColors.pinned"
            :key="'pinned-' + color"
            class="quick-color-item"
          >
            <button
              type="button"
              class="quick-color-swatch"
              :class="{ 'is-selected': color === activeColor }"
              :style="{ '--quick-color': color }"
              :title="color"
              :aria-label="`${t('使用颜色')} ${color}`"
              @click="chooseColor(color)"
            >
              <span class="quick-color-fill" />
            </button>
            <button
              type="button"
              class="quick-color-remove"
              :title="t('删除固定颜色')"
              :aria-label="t('删除固定颜色')"
              @click="removePinnedColor(color)"
            >
              ×
            </button>
          </div>
          <button
            type="button"
            class="quick-color-add"
            :disabled="!canPinActiveColor"
            :title="addPinTitle"
            :aria-label="t('固定当前颜色')"
            @click="handlePinActiveColor"
          >
            +
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script lang="ts">
export default {
  name: 'QuickColorPicker',
  inheritAttrs: false
}
</script>

<script lang="ts" setup>
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  ref,
  watch
} from 'vue'
import { useI18n } from 'vue-i18n'
import {
  MAX_PINNED_COLORS,
  normalizeColor,
  removePinnedColor,
  useQuickColors
} from '@/hooks/useQuickColors'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  popperClass: {
    type: String,
    default: ''
  }
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: string | null): void
  (event: 'change', value: string | null): void
  (event: 'activeChange', value: string | null): void
}>()

const {
  quickColors,
  addRecentColor,
  addPinnedColor
} = useQuickColors()
const { t } = useI18n()

const instance = getCurrentInstance()
const instanceKey = `${instance?.uid ?? 'picker'}-${Math.random().toString(36).slice(2, 8)}`
const popoverClass = `howdz-color-picker-${instanceKey}`
const fullPopperClass = computed(() => [
  'howdz-color-picker',
  popoverClass,
  props.popperClass
].filter(Boolean).join(' '))

const pickerRef = ref<any>()
const teleportTarget = ref<HTMLElement | null>(null)
const activeColor = ref(normalizeColor(props.modelValue))

const isActivePinned = computed(() => (
  !!activeColor.value && quickColors.pinned.includes(activeColor.value)
))

const canPinActiveColor = computed(() => (
  !!activeColor.value &&
  !isActivePinned.value &&
  quickColors.pinned.length < MAX_PINNED_COLORS
))

const addPinTitle = computed(() => {
  if (!activeColor.value) return t('请先选择颜色')
  if (isActivePinned.value) return t('当前颜色已固定')
  if (quickColors.pinned.length >= MAX_PINNED_COLORS) return t('固定颜色已达上限')
  return t('固定当前颜色')
})

watch(() => props.modelValue, (value) => {
  activeColor.value = normalizeColor(value)
})

let targetObserver: MutationObserver | null = null
const resolveTeleportTarget = () => {
  const popover = document.querySelector<HTMLElement>(`.${popoverClass}`)
  const content = popover?.firstElementChild
  if (content instanceof HTMLElement) {
    teleportTarget.value = content
    return true
  }
  return false
}

onMounted(() => {
  if (resolveTeleportTarget()) return
  targetObserver = new MutationObserver(() => {
    if (resolveTeleportTarget()) {
      targetObserver?.disconnect()
      targetObserver = null
    }
  })
  targetObserver.observe(document.body, { childList: true, subtree: true })
})

onBeforeUnmount(() => {
  targetObserver?.disconnect()
  targetObserver = null
  teleportTarget.value = null
})

const handleUpdateModelValue = (value: string | null) => {
  activeColor.value = normalizeColor(value)
  emit('update:modelValue', value)
}

const handlePickerChange = (value: string | null) => {
  activeColor.value = normalizeColor(value)
  if (value) addRecentColor(value)
  emit('change', value)
}

const handleActiveChange = (value: string | null) => {
  activeColor.value = normalizeColor(value)
  emit('activeChange', value)
}

const chooseColor = (color: string) => {
  const picker = pickerRef.value
  const normalized = normalizeColor(color)
  if (!picker?.color || !normalized) return
  picker.color.fromString(normalized)
  activeColor.value = normalizeColor(picker.color.value)
  const confirmButton = document.querySelector<HTMLElement>(
    `.${popoverClass} .el-color-dropdown__btn`
  )
  confirmButton?.click()
}

const handlePinActiveColor = () => {
  if (!canPinActiveColor.value) return
  addPinnedColor(activeColor.value)
}
</script>

<style lang="scss">
.howdz-color-picker {
  > div {
    display: flex;
    flex-direction: column;
  }

  .quick-color-palette {
    order: -1;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    padding: 4px 0 8px;
    margin-bottom: 10px;
    border-bottom: 1px solid #ebeef5;
    user-select: none;
  }

  .quick-color-row {
    display: flex;
    align-items: center;
    min-height: 20px;
  }

  .quick-color-label {
    flex: 0 0 44px;
    width: 44px;
    margin-right: 8px;
    font-size: 11px;
    line-height: 20px;
    color: #909399;
    white-space: nowrap;
  }

  .quick-color-list {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  .quick-color-empty {
    font-size: 11px;
    line-height: 20px;
    color: #c0c4cc;
    white-space: nowrap;
  }

  .quick-color-item {
    position: relative;
    flex: 0 0 20px;
    width: 20px;
    height: 20px;
  }

  .quick-color-swatch,
  .quick-color-add {
    box-sizing: border-box;
    width: 20px;
    height: 20px;
    padding: 0;
    margin: 0;
    border-radius: 4px;
    appearance: none;
    cursor: pointer;
  }

  .quick-color-swatch {
    position: relative;
    display: block;
    flex: 0 0 20px;
    overflow: visible;
    border: 0;
    background-color: #fff;
    background-image:
      linear-gradient(45deg, #e5e7eb 25%, transparent 25%, transparent 75%, #e5e7eb 75%),
      linear-gradient(45deg, #e5e7eb 25%, transparent 25%, transparent 75%, #e5e7eb 75%);
    background-size: 8px 8px;
    background-position: 0 0, 4px 4px;

    &::after {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
      content: '';
      pointer-events: none;
    }

    &:hover {
      transform: translateY(-1px);
    }

    &.is-selected {
      outline: 2px solid var(--el-color-primary, #409eff);
      outline-offset: 1px;
    }
  }

  .quick-color-fill {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background-color: var(--quick-color);
  }

  .quick-color-remove {
    position: absolute;
    top: -4px;
    right: -4px;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    padding: 0;
    font-size: 11px;
    line-height: 1;
    color: #fff;
    cursor: pointer;
    background: #73767a;
    border: 1px solid #fff;
    border-radius: 50%;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);

    &:hover {
      background: #f56c6c;
    }
  }

  .quick-color-add {
    display: flex;
    flex: 0 0 20px;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    line-height: 1;
    color: #909399;
    background: transparent;
    border: 1px dashed #c0c4cc;

    &:hover:not(:disabled) {
      color: var(--el-color-primary, #409eff);
      background: var(--el-color-primary-light-9, #ecf5ff);
      border-color: var(--el-color-primary, #409eff);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.45;
    }
  }

  .quick-color-swatch:focus-visible,
  .quick-color-remove:focus-visible,
  .quick-color-add:focus-visible {
    outline: 2px solid var(--el-color-primary, #409eff);
    outline-offset: 2px;
  }
}
</style>
