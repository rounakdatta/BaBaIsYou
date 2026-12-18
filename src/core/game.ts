import { store } from '@/core'
import { getSceneSetup } from '@/core/resource/sceneSetup'
import type { LevelEvents } from '@/core/types'
import { createInstructionDispatchServer } from '@/core/controllers/dispatcher'
import { createMapController } from '@/core/controllers/map'
import { createRuleController } from '@/core/controllers/rule'
import { createRuleScanner } from '@/core/controllers/tools/ruleScanner'
import { RESOURCE_LOCATION } from '@/core/app/configs'

export const startLevel = async (setupFileName: string, signal: AbortSignal, events: LevelEvents) => {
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
  const dispatcher = createInstructionDispatchServer(events, signal)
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

export const pause = () => {
  // stop command listen service.
  store.getDispatchServer()?.disableService()
}

export const resume = () => {
  // start command dispatcher.
  store.initDispatchServer()
}
