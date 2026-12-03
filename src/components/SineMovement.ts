import {SineMovementData} from "../gameData/SineMovementData.ts";
import Entity from "../entities/Entity.ts";
import IComponent from "./IComponent.ts";

/**
 * Moves an entity down at a constant speed while it swings left and right in a sine wave,
 * around the vertical line where it started.
 */
export default class SineMovement implements IComponent {
    private static readonly MILLISECONDS_PER_SECOND: number = 1000;

    public enabled: boolean = true;

    private readonly _data: SineMovementData;
    private _originX: number = 0;
    private _elapsedTime: number = 0;   // Milliseconds since the last reset

    public constructor(data: SineMovementData) {
        this._data = data;
    }

    // Starts a new swing around the line "originX": a pooled entity must not keep the swing of its previous life
    public reset(originX: number) {
        this._originX = originX;
        this._elapsedTime = 0;
    }

    public move(entity: Entity, deltaTime: number) {
        if (!this.enabled)
            return;

        this._elapsedTime += deltaTime;

        const swingsDone: number = this._data.frequency * this._elapsedTime / SineMovement.MILLISECONDS_PER_SECOND;
        entity.x = this._originX + this._data.amplitude * Math.sin(Phaser.Math.PI2 * swingsDone);
        entity.y += this._data.speed * deltaTime;
    }
}
