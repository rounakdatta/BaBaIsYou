<template>
  <div class="pad" role="group" aria-label="Move" @contextmenu.prevent>
    <button
      v-for="direction in CommandType"
      :key="direction"
      :aria-label="'Move ' + direction"
      :class="['key', direction]"
      type="button"
      @pointerdown="press($event, direction)"
      @pointerup="release"
      @pointercancel="release"
      @lostpointercapture="release"
      @click="keyboardClick($event, direction)"
    >
      <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20V4m-7 7 7-7 7 7" fill="none" stroke="currentColor"
              stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </div>
</template>

<script lang="ts" setup>
  import { onUnmounted } from 'vue'
  import { useEventListener } from '@vueuse/core'
  import { CommandType } from '@/core/store/services/command'

  const emit = defineEmits<{ move: [direction: CommandType] }>()
  let timer: number | undefined

  function release() {
    window.clearTimeout(timer)
    timer = undefined
  }

  function press(event: PointerEvent, direction: CommandType) {
    release()
    if (!event.isPrimary || event.button !== 0) return
    const button = event.currentTarget as HTMLButtonElement
    button.setPointerCapture(event.pointerId)
    emit('move', direction)
    const repeat = () => {
      emit('move', direction)
      timer = window.setTimeout(repeat, 155)
    }
    timer = window.setTimeout(repeat, 350)
  }

  // Screen readers and keyboards activate via click without a pointerdown.
  function keyboardClick(event: MouseEvent, direction: CommandType) {
    if (event.detail === 0) emit('move', direction)
  }

  useEventListener(window, 'blur', release)
  useEventListener(document, 'visibilitychange', release)
  onUnmounted(release)
</script>

<style scoped lang="scss">
  .pad {
    --size: clamp(48px, min(17vw, 10dvh), 74px);
    display: grid;
    gap: 6px;
    grid-template-areas: ". up ." "left . right" ". down .";
    grid-template-columns: repeat(3, var(--size));
    grid-template-rows: repeat(3, var(--size));
    justify-content: center;
    touch-action: none;
    user-select: none;
  }

  button {
    padding: 0;
    color: var(--gold);
    border-radius: 24%;
    touch-action: none;
    &:active { background: var(--gold); color: #181521; }
  }

  .up { grid-area: up; }
  .left { grid-area: left; svg { transform: rotate(-90deg); } }
  .right { grid-area: right; svg { transform: rotate(90deg); } }
  .down { grid-area: down; svg { transform: rotate(180deg); } }
  @media (orientation: landscape) {
    .pad { --size: clamp(48px, min(8vw, 16dvh), 72px); }
  }
</style>
