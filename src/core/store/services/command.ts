import mousetrap from 'mousetrap'
import { none, some } from 'fp-ts/es6/Option'
import type { Option } from 'fp-ts/es6/Option'
import { MAX_COMMAND_AMOUNT } from '@/core/app/configs'
import { ObservableSubject } from '@/core/observer/observable'
import type { Observer } from '@/core/observer/observer'

export enum CommandType {
  UP = 'up',
  DOWN = 'down',
  LEFT = 'left',
  RIGHT = 'right'
}

export interface Command {
  readonly value: CommandType | 'wait' | 'undo'
}

export interface CommandService {
  nextCommand: () => Option<Readonly<Command>>
  addCommand: (command: Command) => void
  clearCommand: () => void
  initCommandWatchService: () => void
  connectDispatchListener: (listener: Observer) => void
}

class CommandServiceConcrete implements CommandService {
  private readonly _commands: Command[] = []
  private readonly _dispatchNotifier = new ObservableSubject()

  public addCommand(command: Command): void {
    if (this._commands.length >= MAX_COMMAND_AMOUNT) return
    this._commands.push(command)
    this._dispatchNotifier.setChanged()
    void this._dispatchNotifier.notifyObservers()
  }

  public connectDispatchListener(listener: Observer): void {
    // Only the current level owns the input queue.
    this._dispatchNotifier.deleteObservers()
    this._dispatchNotifier.addObserver(listener)
  }

  public clearCommand(): void {
    this._commands.length = 0
  }

  public nextCommand(): Option<Readonly<Command>> {
    const command = this._commands.shift()
    return command ? some(command) : none
  }

  public initCommandWatchService(): void {
    const keys = { up: 'w', down: 's', left: 'a', right: 'd' }
    for (const value of Object.values(CommandType)) {
      mousetrap.bind([value, keys[value]], () => {
        this.addCommand({ value })
        return false
      }, 'keydown')
    }
  }
}

export const createCommandService = (): CommandService => new CommandServiceConcrete()
