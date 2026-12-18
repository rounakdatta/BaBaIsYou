import type { Command } from '@/core/store/services/command'
import type { ThingSetup } from '@/core/types/things'
import type { Species } from '@/core/resource'
import type { CharacterType } from '@/core/types/characters'
import type { NounType } from '@/core/types/nouns'
import type { PropertyType } from '@/core/types/properties'
import type { OperatorType } from '@/core/types/operators'

export type ThingType = CharacterType | PropertyType | NounType | OperatorType

export type ThingSetupMap = Map<{ species: Species, name: string }, Array<ThingSetup>>


export interface SceneSetup {
  readonly id: string
  readonly name: string
  readonly sceneWidth: number
  readonly sceneHeight: number
  readonly thingsMap: ThingSetupMap
}

export interface LevelEvents {
  onWin: () => void
  onLoss: () => void
  onUndoChange: (available: boolean) => void
}

export interface GameCore {
  gameView: HTMLCanvasElement
  move: (value: Command['value']) => void
  startLevel: (setupFileName: string, signal: AbortSignal, events: LevelEvents) => Promise<void>
  pause: () => void
  resume: () => void
}
