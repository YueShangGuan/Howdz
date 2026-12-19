<template>
  <div
    class="text-icon"
    :style="{ color, fontSize: fontSize + 'px' }"
  >
    <span
      v-for="(line, index) in lines"
      :key="index"
      class="text-icon__line"
    >{{ line }}</span>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

const props = defineProps({
  text: {
    type: String,
    default: ''
  },
  size: {
    type: [String, Number],
    default: 28
  },
  color: {
    type: String,
    default: ''
  }
})

// 每两个字一行，最多显示四个字
const lines = computed(() => {
  const chars = Array.from(props.text || '').slice(0, 4)
  const result: string[] = []
  for (let index = 0; index < chars.length; index += 2) {
    result.push(chars.slice(index, index + 2).join(''))
  }
  return result
})

const fontSize = computed(() => {
  return Number.parseFloat(String(props.size)) || 28
})
</script>

<style lang="scss" scoped>
.text-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-weight: bold;
  line-height: 1.05;
  text-align: center;

  &__line {
    display: block;
    white-space: nowrap;
  }
}
</style>
