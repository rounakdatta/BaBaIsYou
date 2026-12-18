<template>
  <div class="play" @contextmenu.prevent>
    <header>
      <h1>{{ level.name }}</h1>
      <nav aria-label="Game controls">
        <button class="shortcut" title="Undo (Z)" :disabled="!canUndo" @click="move('undo')">Undo</button>
        <button class="shortcut" title="Wait (Space)" :disabled="!ready" @click="move('wait')">Wait</button>
        <button aria-label="Pause" title="Pause" :disabled="!ready" @click="pause()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="4" /></svg>
        </button>
        <button aria-label="Restart level" title="Restart level" :disabled="!ready" @click="pause(MenuType.RESTART)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.4 7M4 4v6h6" /></svg>
        </button>
        <button :aria-label="muted ? 'Play music' : 'Mute music'" :disabled="!ready" @click="toggleMusic">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3z" />
            <path v-if="muted" d="m16 10 5 5m0-5-5 5" />
            <path v-else d="M16 9a5 5 0 0 1 0 6m3-9a10 10 0 0 1 0 12" />
          </svg>
        </button>
        <button v-if="isSupported" :aria-label="isFullscreen ? 'Exit fullscreen' : 'Fullscreen'" @click="toggle">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="isFullscreen" d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4" />
            <path v-else d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />
          </svg>
        </button>
      </nav>
    </header>

    <div
      id="game-layer"
      ref="board"
      @pointerdown="beginSwipe"
      @pointerup="endSwipe"
      @pointercancel="swipe = undefined"
    >
      <div v-if="failed" role="alert" class="error">
        Couldn’t load this level.
        <button class="key primary" @click="load">Try again</button>
        <button class="key" @click="toMenu">Return to menu</button>
      </div>
      <p v-else-if="!ready" role="status">Loading…</p>
    </div>

    <div class="controls">
      <MovePad v-if="ready" :key="menu" :can-undo="canUndo" @move="move" />
      <p v-if="ready">Swipe the board or hold an arrow</p>
    </div>
  </div>

  <Menu
    v-if="menu"
    :key="menu"
    :mode="menu"
    :can-undo="menu === MenuType.YOU_GONE && canUndo"
    :can-advance="menu === MenuType.WIN && nextLevel <= levels.length"
    @undo="undoLoss"
    @next="router.replace({ name: 'Game', params: { id: nextLevel } })"
    @restart="load"
    @resume="resume"
    @to-menu="toMenu"
    @to-home="router.replace({ name: 'Home' })"
  />
</template>

<script lang="ts" setup>
  import { onMounted, onUnmounted, ref } from 'vue'
  import { useEventListener, useFullscreen, useLocalStorage } from '@vueuse/core'
  import { useRouter } from 'vue-router'
  import levels, { type Level } from '@/assets/levels'
  import { useSolvedLevels } from '@/progress'
  import type { GameCore } from '@/core/types'
  import { type Command, CommandType } from '@/core/store/services/command'
  import { MenuType } from '@/types'
  import Menu from '@/components/MainMenu.vue'
  import MovePad from '@/components/MovePad.vue'

  const props = defineProps<{ level: Level }>()
  const router = useRouter()
  const nextLevel = Number(router.currentRoute.value.params.id) + 1
  const solved = useSolvedLevels()
  const canUndo = ref(false)
  const { isSupported, isFullscreen, toggle } = useFullscreen(undefined, { autoExit: true })
  const board = ref<HTMLElement>()
  const ready = ref(false)
  const failed = ref(false)
  const menu = ref<MenuType>()
  const muted = useLocalStorage('music-muted', false)
  const music = new Audio()
  music.loop = true
  music.preload = 'none'
  if (props.level.backgroundMusic) music.src = '/music/' + props.level.backgroundMusic

  let lifetime = new AbortController()
  let game: GameCore
  let swipe: PointerEvent | undefined

  function move(direction: Command['value']) {
    if (ready.value && !menu.value) game.move(direction)
  }

  function beginSwipe(event: PointerEvent) {
    swipe = undefined
    if (!event.isPrimary || event.button !== 0 || !ready.value) return
    board.value?.setPointerCapture(event.pointerId)
    swipe = event
  }

  function endSwipe(event: PointerEvent) {
    if (swipe?.pointerId !== event.pointerId) return
    const dx = event.clientX - swipe.clientX
    const dy = event.clientY - swipe.clientY
    swipe = undefined
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return
    if (Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? CommandType.LEFT : CommandType.RIGHT)
    else move(dy < 0 ? CommandType.UP : CommandType.DOWN)
  }

  function playMusic() {
    if (!muted.value && music.src && !document.hidden) {
      music.play().catch(error => {
        if (error.name !== 'AbortError') muted.value = true
      })
    }
  }

  function toggleMusic() {
    muted.value = !muted.value
    if (muted.value) music.pause()
    else playMusic()
  }

  function pause(mode = MenuType.GENERAL) {
    swipe = undefined
    menu.value = mode
    game.pause()
    music.pause()
  }

  function resume() {
    menu.value = undefined
    game.resume()
    playMusic()
  }

  function undoLoss() {
    resume()
    move('undo')
  }

  function toMenu() {
    if (window.history.state?.back === '/levels') router.back()
    else router.replace({ name: 'Level' })
  }

  async function load() {
    lifetime.abort()
    lifetime = new AbortController()
    const { signal } = lifetime
    canUndo.value = false
    game?.gameView.remove()
    ready.value = false
    failed.value = false
    menu.value = undefined
    try {
      const { default: createGameCore } = await import('@/core')
      game = await createGameCore()
      if (!board.value) return
      await game.startLevel(props.level.setupFileName, signal, {
        onUndoChange: available => { canUndo.value = available },
        onLoss: () => pause(MenuType.YOU_GONE),
        onWin: () => {
          solved.value[props.level.setupFileName] = true
          pause(MenuType.WIN)
        }
      })
      if (!board.value) return
      board.value.appendChild(game.gameView)
      ready.value = true
      music.currentTime = 0
      playMusic()
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      failed.value = true
    }
  }

  useEventListener(window, 'keydown', event => {
    if (!ready.value || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key.toLowerCase() === 'z' || event.key === 'Backspace') {
      event.preventDefault()
      if (menu.value === MenuType.YOU_GONE && canUndo.value) undoLoss()
      else move('undo')
      return
    }
    if (menu.value) return
    if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      move('wait')
      return
    }
    if (event.repeat) return
    if (event.key === 'Escape' || event.key.toLowerCase() === 'r') {
      event.preventDefault()
      pause(event.key === 'Escape' ? MenuType.GENERAL : MenuType.RESTART)
    }
  })

  useEventListener(document, 'visibilitychange', () => {
    if (document.hidden && ready.value && !menu.value) pause()
  })

  onMounted(load)
  onUnmounted(() => {
    lifetime.abort()
    game?.pause()
    music.pause()
  })
</script>

<style scoped lang="scss">
  .play {
    height: 100%;
    display: grid;
    grid-template: "header" auto "board" minmax(0, 1fr) "controls" auto / minmax(0, 1fr);
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
  }

  header {
    grid-area: header;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 8px 4px 16px;
  }
  h1 {
    font-weight: 750;
    line-height: 1.15;
    font-size: clamp(0.85rem, 4vw, 1.1rem);
  }
  nav {
    display: flex;
    button {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      &:active { color: var(--gold); }
    }
    .shortcut {
      width: 64px;
      font-weight: 700;
      &:disabled { opacity: 0.48; }
    }
    svg {
      width: 23px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  }

  #game-layer {
    grid-area: board;
    container-type: size;
    display: grid;
    place-items: center;
    background: black;
    :deep(canvas) {
      display: block;
      width: min(100cqw, 100cqh * var(--board-ratio));
      height: auto;
    }
  }
  .error { display: grid; gap: 12px; }
  .controls {
    grid-area: controls;
    display: none;
    text-align: center;
    color: #cbc6d8;
    font-size: 0.8125rem;
    padding: clamp(12px, 4dvh, 40px) 8px;
    p { margin-top: 1rem; }
  }

  @media (any-pointer: coarse), (max-width: 600px) {
    .controls { display: block; }
    nav .shortcut { display: none; }
    @media (orientation: landscape) {
      .play {
        grid-template:
          "board ." 1fr
          "board header" auto
          "board controls" auto
          "board ." 1fr / minmax(0, 1fr) auto;
      }
      header {
        flex-direction: column;
        justify-content: end;
        gap: 1.5dvh;
        padding: 0 4px;
      }
      h1 { font-size: 0.875rem; }
      .controls { padding: clamp(6px, 3dvh, 18px) 8px; }
      .controls p { display: none; }
      @media (max-height: 260px) {
        h1 { display: none; }
        .controls { padding-block: 2px; }
      }
    }
    @media (max-height: 550px) {
      .controls p { display: none; }
    }
  }
</style>
