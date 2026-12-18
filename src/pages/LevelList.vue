<template>
  <div class="levels">
    <header>
      <router-link :to="{ name: 'Home' }" replace aria-label="Back to home">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 12H4m7-7-7 7 7 7" />
        </svg>
      </router-link>
      <h1>Choose a level</h1>
      <span class="progress" :aria-label="solvedCount + ' of ' + levels.length + ' solved'">{{ solvedCount }} / {{ levels.length }}</span>
    </header>
    <ol>
      <li v-for="(level, i) in levels" :key="level.setupFileName" :class="{ bonus: level === bonusLevels[0] }">
        <h2 v-if="level === bonusLevels[0]">Bonus puzzles</h2>
        <button
          class="key" type="button"
          :aria-description="solved[level.setupFileName] ? 'Solved' : undefined"
          @click="router.push({ name: 'Game', params: { id: i + 1 } })"
        >
          <span aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          {{ level.name }}
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="solved[level.setupFileName]" class="solved" d="m3 12 6 6L21 6" />
            <path v-else d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </li>
    </ol>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue'
  import { useSolvedLevels } from '@/progress'
  import { useRouter } from 'vue-router'
  import levels, { bonusLevels } from '@/assets/levels'

  const router = useRouter()
  const solved = useSolvedLevels()
  const solvedCount = computed(() => levels.filter(level => solved.value[level.setupFileName]).length)
</script>

<style lang="scss" scoped>
  .levels { max-width: 65rem; margin: auto; }

  header {
    position: sticky;
    top: 0;
    z-index: 1;
    background: #100f17;
    padding: 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-weight: 800;
    font-size: 1.25rem;
    a { padding: 12px; }
  }

  .progress {
    margin-left: auto;
    padding-right: 0.75rem;
    color: var(--gold);
    font-size: 0.9375rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .solved { color: var(--gold); stroke-width: 3.5; }

  ol {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
    gap: 0.75rem;
    padding: 0.5rem 1rem 1rem;
  }

  .bonus { grid-column: 1; }
  h2 { font-size: 1.125rem; font-weight: 750; margin: 0.75rem 0; }
  li { align-self: end; }
  button {
    width: 100%;
    min-height: 56px;
    gap: 0.9rem;
    text-align: left;
    span { color: var(--gold); font-variant-numeric: tabular-nums; }
    svg { margin-left: auto; color: #c2bacf; }
  }

  svg {
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2.5px;
  }
</style>
