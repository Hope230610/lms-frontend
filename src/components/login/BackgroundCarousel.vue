<template>
  <div class="login-bg-carousel">
    <div
      v-for="(image, index) in normalizedImages"
      :key="`${index}-${image}`"
      class="login-bg-carousel__layer"
      :class="{ 'is-active': index === activeIndex }"
    >
      <img class="login-bg-carousel__image" :src="image" alt="" />
    </div>
    <div class="login-bg-carousel__overlay" :style="{ '--overlay-opacity': String(overlayOpacity) }"></div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  images: {
    type: Array,
    default: () => []
  },
  intervalMs: {
    type: Number,
    default: 5000
  },
  overlayOpacity: {
    type: Number,
    default: 0.4
  }
})

const normalizedImages = computed(() => props.images.filter(Boolean))
const activeIndex = ref(0)
let timerId = null

const stopTimer = () => {
  if (timerId) {
    clearInterval(timerId)
    timerId = null
  }
}

const startTimer = () => {
  stopTimer()
  if (normalizedImages.value.length <= 1) return
  timerId = setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % normalizedImages.value.length
  }, Math.max(2000, props.intervalMs))
}

watch(
  () => normalizedImages.value.length,
  (length) => {
    if (activeIndex.value >= length) {
      activeIndex.value = 0
    }
    startTimer()
  }
)

watch(
  () => props.intervalMs,
  () => {
    startTimer()
  }
)

onMounted(() => {
  startTimer()
})

onBeforeUnmount(() => {
  stopTimer()
})
</script>
