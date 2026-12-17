import { store } from '@/core'
import { getSceneSetup } from '@/core/resource/sceneSetup'
import type { GameResult } from '@/core/types'
import { sleep } from '@/core/utils/time'
import { createInstructionDispatchServer } from '@/core/controllers/dispatcher'
import { createMapController } from '@/core/controllers/map'
import { createRuleController } from '@/core/controllers/rule'
import { createRuleScanner } from '@/core/controllers/tools/ruleScanner'
import { RESOURCE_LOCATION } from '@/core/app/configs'

export const startLevel = async (setupFileName: string, signal: AbortSignal) => {
  const stageBuilder = store.getStageBuilder()

  if (store.getDispatchServer()) {
    // stop command listen service.
    store.disposeDispatchServer()
  }

  // Back can close a level before the phone finishes downloading it.
  // Only the current page may replace the shared scene and controllers.
  const [sceneSetup] = await Promise.all([
    getSceneSetup(setupFileName, signal),
    store.loadResources(RESOURCE_LOCATION)
  ])
  signal.throwIfAborted()

  const mapController = createMapController()
  store.setMapController(mapController)

  const ruleController = createRuleController(mapController)
  store.setRuleController(ruleController)

  const scanner = createRuleScanner(ruleController, mapController)
  store.setScanner(scanner)

  // create a new dispatcher.
  const dispatcher = createInstructionDispatchServer()
  store.setDispatchServer(dispatcher)
  store.connectDispatchListener(dispatcher.commandListener)

  // remove container on stage.
  await stageBuilder.removeScene()

  // build the scene.
  await stageBuilder.addGameScene(sceneSetup)

  // start command dispatcher.
  store.initDispatchServer()

  // start listen keyboard event
  store.initCommandWatchService()
}

export let gameOver: (gameResult: GameResult) => Promise<void>
export let youGone: (existYou: boolean) => Promise<void>

export const setYouGoneOutsideHandler = (outsideHandler: (existYou: boolean) => Promise<void>): void => {
  youGone = async (existYou: boolean) => {
    await outsideHandler(existYou)
  }
}

export const setGameOverOutsideHandler = (outsideHandler: (gameResult: GameResult) => Promise<void>): void => {
  gameOver = async (gameResult: GameResult) => {
    const dispatcher = store.getDispatchServer()
    dispatcher.disableService()
    await sleep(300)
    if (dispatcher === store.getDispatchServer()) await outsideHandler(gameResult)
  }
}

export const pause = () => {
  // stop command listen service.
  store.getDispatchServer()?.disableService()
}

export const resume = () => {
  // start command dispatcher.
  store.initDispatchServer()
}
