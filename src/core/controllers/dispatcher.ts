import { ObservableSubject } from '../observer/observable'
import { isSome, none, some } from 'fp-ts/es6/Option'
import type { Option } from 'fp-ts/es6/Option'
import type { Instruction } from '@/core/instructions'
import PriorityQueue from '@/core/data-structures/priorityQueue'
import type { Observer } from '@/core/observer/observer'
import { getUid } from '@/core/utils/ulid'
import { store } from '@/core'
import type { LevelEvents } from '@/core/types'
import { sleep } from '@/core/utils/time'
import { captureTurn, changedPieces, restoreTurn, type Turn } from './turn'


export class InstructionDispatchServerConcrete extends ObservableSubject {
  private _runningCommand = false
  private _isActive = false
  private _pendingInstructions: PriorityQueue<Instruction>
  private readonly _history: Turn[] = []

  public commandListener: Observer

  constructor(private readonly events: LevelEvents, private readonly signal: AbortSignal) {
    super()
    this._pendingInstructions = new PriorityQueue<Instruction>()
    this.commandListener = {
      observeId: getUid(),
      update: async () => {
        await this._run()
      }
    }
  }

  public enableService() {
    this._isActive = true
  }

  public disableService() {
    this._isActive = false
    store.clearCommand()
  }

  private static _judgementInstructionPriority(instruction: Instruction): number {
    const instructionPriority = instruction.getPriority()
    if (!instructionPriority) return Date.now()
    return instructionPriority
  }

  public addInstructions(instructions: Array<Instruction>): void {
    for (const instruction of instructions) {
      const priority = InstructionDispatchServerConcrete._judgementInstructionPriority(instruction)
      this._pendingInstructions.add(instruction, priority)
    }
  }

  private _nextInstruction(): Option<Readonly<Instruction>> {
    const nextInstruction = this._pendingInstructions.poll()
    if (!nextInstruction) return none
    return some(nextInstruction)
  }

  private _scanRules() {
    store.getRuleController().refreshAll()
    store.getScanner().findRulesFromMap(store.getAppEdge())
  }

  private _isCurrent() {
    return !this.signal.aborted && this === store.getDispatchServer()
  }

  private async _executeInstructions() {
    let currentInstruction = this._nextInstruction()
    while (isSome(currentInstruction) && this._isCurrent()) {
      await currentInstruction.value.perform()
      currentInstruction = this._nextInstruction()
    }
  }

  private async _run() {
    if (!this._isActive) {
      store.clearCommand()
      return
    }
    if (this._runningCommand) return

    this._runningCommand = true
    try {
      while (this._isActive) {
        const nextCommand = store.nextCommand()
        if (!isSome(nextCommand)) break
        const command = nextCommand.value
        if (command.value === 'undo') {
          const turn = this._history.pop()
          if (!turn) continue
          await restoreTurn(turn)
          this._scanRules()
          this.events.onUndoChange(this._history.length > 0)
          continue
        }

        const before = captureTurn()
        if (command.value !== 'wait') {
          this.setChanged()
          await this.notifyObservers(command)
          if (!this._pendingInstructions.size()) continue
          await this._executeInstructions()
          if (!this._isCurrent()) return
          this._scanRules()
        }

        await store.getRuleController().processImmediateChanges()
        if (this._pendingInstructions.size()) {
          await this._executeInstructions()
          if (!this._isCurrent()) return
          this._scanRules()
        }

        const changes = changedPieces(before)
        if (changes.length) {
          this._history.push(changes)
          this.events.onUndoChange(true)
        }

        const outcome = store.getMapController().outcome(store.getRuleController())
        if (outcome === 'win') {
          this.disableService()
          await sleep(300)
          if (this._isCurrent()) this.events.onWin()
        } else if (outcome === 'loss') {
          this.disableService()
          this.events.onLoss()
        }
      }
    } finally {
      this._runningCommand = false
    }
  }
}

export type InstructionDispatchServer = InstructionDispatchServerConcrete

export const createInstructionDispatchServer = (events: LevelEvents, signal: AbortSignal) => {
  return new InstructionDispatchServerConcrete(events, signal)
}

