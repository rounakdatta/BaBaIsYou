<template>
  <dialog ref="dialog" aria-labelledby="menu-heading" @cancel.prevent="dismiss">
    <h2 id="menu-heading">
      <WinText v-if="mode === MenuType.WIN" />
      <template v-else-if="mode === MenuType.RESTART">Are you sure you want to restart?</template>
      <template v-else-if="mode === MenuType.YOU_GONE">No more You</template>
      <template v-else>Paused</template>
    </h2>
    <div class="actions">
      <button v-if="canResume" class="key primary" @click="emit('resume')">
        {{ mode === MenuType.RESTART ? 'No' : 'Resume' }}
      </button>
      <button v-if="canUndo" class="key primary" @click="emit('undo')">Undo last turn</button>
      <button v-if="canAdvance" class="key primary" @click="emit('next')">Next level</button>
      <button class="key" :class="{ primary: !canResume && !canUndo && !canAdvance }" @click="emit('restart')">
        {{ mode === MenuType.RESTART ? 'Yes' : 'Restart' }}
      </button>
      <template v-if="mode !== MenuType.RESTART">
        <button class="key" @click="emit('toMenu')">Return to menu</button>
        <button class="key" @click="emit('toHome')">Return to home</button>
      </template>
    </div>
  </dialog>
</template>

<script lang="ts" setup>
  import { onMounted, ref } from 'vue'
  import { MenuType } from '@/types'
  import WinText from './WinText.vue'

  const props = defineProps<{ mode: MenuType, canUndo: boolean, canAdvance: boolean }>()
  const emit = defineEmits(['resume', 'restart', 'toMenu', 'toHome', 'undo', 'next'])
  const dialog = ref<HTMLDialogElement>()
  const canResume = props.mode === MenuType.GENERAL || props.mode === MenuType.RESTART

  function dismiss() {
    if (canResume) emit('resume')
    else emit('toMenu')
  }

  onMounted(() => dialog.value?.showModal())
</script>

<style lang="scss" scoped>
  dialog {
    width: min(92vw, 22rem);
    max-height: 94dvh;
    margin: auto;
    padding: 1.25rem;
    background: #1c1928;
    color: white;
    border-radius: 20px;
    &::backdrop { background: #080713c9; }
  }

  h2 {
    font-weight: 800;
    font-size: 1.3rem;
    text-align: center;
    margin-bottom: 1rem;
    :deep(img) { width: 100%; max-height: 25dvh; object-fit: contain; }
  }

  .actions { display: grid; gap: 0.75rem; }

  @media (orientation: landscape) and (max-height: 420px) {
    dialog { width: min(92vw, 30rem); padding: 1rem; }
    .actions { grid-template-columns: repeat(2, 1fr); }
  }
</style>
