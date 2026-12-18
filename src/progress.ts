import { useLocalStorage } from '@vueuse/core'

// Stable filenames keep completed puzzles marked if the picker is reordered.
export const useSolvedLevels = () => useLocalStorage<Record<string, boolean>>('solved-levels', {})
