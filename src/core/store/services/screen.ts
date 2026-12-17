import type { Application } from 'pixi.js'
import { BLOCK_SIZE } from '@/core/app/configs'

export interface Edge {
  maxX: number
  maxY: number
}

export interface ScreenService {
  setAppSize: (width: number, height: number) => void
  getAppEdge: () => Readonly<Edge>
  bindAppToScreenService: (app: Application) => void
}

class ScreenServiceConcrete implements ScreenService {
  private _gameApp!: Application
  private _edge!: Edge

  public getAppEdge(): Readonly<Edge> {
    return this._edge
  }

  public setAppSize(width: number, height: number): void {
    this._edge = { maxX: width - 1, maxY: height - 1 }
    this._gameApp.renderer.resize(width * BLOCK_SIZE, height * BLOCK_SIZE)
    this._gameApp.canvas.style.setProperty('--board-ratio', String(width / height))
  }

  public bindAppToScreenService(app: Application): void {
    this._gameApp = app
  }
}

export const createScreenService = (): ScreenService => new ScreenServiceConcrete()
