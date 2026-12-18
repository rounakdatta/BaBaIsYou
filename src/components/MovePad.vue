<template>
  <div class="pad" role="group" aria-label="Move" @contextmenu.prevent>
    <button
      v-for="direction in actions"
      :key="direction"
      :aria-label="labels[direction]"
      :disabled="direction === 'undo' && !canUndo"
      :class="['key', direction]"
      type="button"
      @pointerdown="press($event, direction)"
      @pointerup="release"
      @pointercancel="release"
      @lostpointercapture="release"
      @click="keyboardClick($event, direction)"
    >
      <template v-if="direction === 'undo' || direction === 'wait'">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="direction === 'undo'" d="M9 4 3 10l6 6M4 10h11a6 6 0 0 1 0 12h-3" />
          <path v-else d="M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4" />
        </svg>
        {{ labels[direction] }}
      </template>
      <svg v-else width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20V4m-7 7 7-7 7 7" fill="none" stroke="currentColor"
              stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </div>
</template>

<script lang="ts" setup>
  import { onUnmounted } from 'vue'
  import { useEventListener } from '@vueuse/core'
  import { type Command, CommandType } from '@/core/store/services/command'

  type Action = Command['value']
  defineProps<{ canUndo: boolean }>()
  const emit = defineEmits<{ move: [direction: Action] }>()
  const actions = [CommandType.UP, CommandType.LEFT, CommandType.RIGHT, 'undo', CommandType.DOWN, 'wait'] as const
  const labels: Record<Action, string> = {
    up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', undo: 'Undo', wait: 'Wait'
  }
  let timer: number | undefined

  function release() {
    window.clearTimeout(timer)
    timer = undefined
  }

  function press(event: PointerEvent, direction: Action) {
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
  function keyboardClick(event: MouseEvent, direction: Action) {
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
    grid-template-areas: ". up ." "left . right" "undo down wait";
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

  .undo { grid-area: undo; }
  .wait { grid-area: wait; }
  .undo, .wait {
    flex-direction: column;
    background: #211f30;
    color: #ded9ec;
    font-size: clamp(0.75rem, 0.23 * var(--size), 0.875rem);
    line-height: 1.3;
    gap: 2px;
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    &:disabled { opacity: 0.48; }
  }
  .up { grid-area: up; }
  .left { grid-area: left; svg { transform: rotate(-90deg); } }
  .right { grid-area: right; svg { transform: rotate(90deg); } }
  .down { grid-area: down; svg { transform: rotate(180deg); } }
  @media (orientation: landscape) {
    .pad { --size: clamp(48px, min(8vw, 16dvh), 72px); }
  }
</style>
