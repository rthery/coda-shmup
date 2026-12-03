import {Physics} from 'phaser';
import {BulletData} from "../gameData/BulletData.ts";
import {SpreadShotData} from "../gameData/SpreadShotData.ts";
import Entity from "../entities/Entity.ts";
import Weapon from "./Weapon.ts";

/**
 * A weapon that fires several bullets at once, spread in a fan centered on the forward direction of the source.
 *
 * Over a full circle (360 degrees) the first and the last bullet would fly the same way: the fan closes on itself,
 * so there are as many gaps as bullets instead of one less.
 */
export default class SpreadWeapon extends Weapon {
    private static readonly FULL_CIRCLE_DEGREES: number = 360;

    private readonly _count: number;
    private readonly _angleStep: number;    // Radians between two neighbouring bullets

    constructor(bullets: Physics.Arcade.Group, bulletData: BulletData, spreadShot: SpreadShotData) {
        super(bullets, bulletData);

        this._count = spreadShot.count;
        this._angleStep = SpreadWeapon.computeAngleStep(spreadShot);
    }

    public shoot(source: Entity) {
        // The fan is centered on the forward direction: the first bullet is half a fan away on the left
        const firstBulletOffset: number = -this._angleStep * (this._count - 1) / 2;

        for (let i: number = 0; i < this._count; i++) {
            this.shootAtAngle(source, source.rotation + firstBulletOffset + i * this._angleStep);
        }
    }

    private static computeAngleStep(spreadShot: SpreadShotData): number {
        const isFullCircle: boolean = spreadShot.angle >= SpreadWeapon.FULL_CIRCLE_DEGREES;
        const gapCount: number = isFullCircle ? spreadShot.count : spreadShot.count - 1;
        if (gapCount <= 0)
            return 0;

        return Phaser.Math.DegToRad(spreadShot.angle) / gapCount;
    }
}
