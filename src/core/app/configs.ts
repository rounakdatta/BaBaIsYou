import type { ApplicationOptions } from 'pixi.js'

// Render each tile at the atlas's native resolution. CSS fits this buffer to
// the available space, so rotating never rebuilds a level or changes its state.
export const BLOCK_SIZE = 48

export const appOptions: Partial<ApplicationOptions> = {
  width: 1,
  height: 1,
  preference: ['webgl', 'canvas'],
  sharedTicker: true,
  autoStart: false
}

export const MAX_COMMAND_AMOUNT = 8
export const THING_MOVE_DURATION = 80
export const RESOURCE_LOCATION = '/things/game_sprites.json'
