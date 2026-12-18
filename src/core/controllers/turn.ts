import { store } from '@/core'
import type { Thing } from '@/core/things'
import { MapUpdateSituation } from './map'

// Read logical positions, never the interpolated pixels of an in-flight move.
// Keep only changed pieces in history. A push, a transformation and a loss
// caused by the same input must be reversible as a single turn.
export function captureTurn() {
  const pieces = store.getContainerBuilder().gameScene.children as Thing[]
  return pieces.map((piece, index) => ({
    piece, index, x: piece.blockX, y: piece.blockY, direction: piece.towards,
    flipped: piece.scale.x < 0, name: piece.thingName
  }))
}

export type Turn = ReturnType<typeof captureTurn>

export function changedPieces(before: Turn): Turn {
  return before.filter(({ piece, x, y, direction, name, flipped }) =>
    !piece.parent || piece.blockX !== x || piece.blockY !== y || piece.towards !== direction ||
    piece.thingName !== name || (piece.scale.x < 0) !== flipped
  )
}

export async function restoreTurn(turn: Turn) {
  const scene = store.getContainerBuilder().gameScene
  const map = store.getMapController()
  const dispatcher = store.getDispatchServer()

  for (const { piece, index, x, y, direction, flipped, name } of turn) {
    if (!piece.parent) scene.addChildAt(piece, index)
    if (piece.thingName !== name) {
      piece.thingName = name
      piece.textures = store.getAnimationTextures(piece.species, name)
    }
    piece.play()
    if (piece.blockX !== x) piece.blockX = x
    if (piece.blockY !== y) piece.blockY = y
    piece.updateTowards(direction)
    piece.scale.x = (flipped ? -1 : 1) * Math.abs(piece.scale.x)
  }

  // Rebuild both indexes in scene order so revived pieces have their
  // original place in the movement order, including overlapping pieces.
  map.clean()
  dispatcher.deleteObservers()
  for (const piece of scene.children as Thing[]) {
    dispatcher.addObserver(piece.thingController)
    await map.update(piece, MapUpdateSituation.APPEAR)
  }
}
