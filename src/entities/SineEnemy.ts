import type {BulletData} from '../gameData/BulletData.ts';
import type {SineEnemyData} from '../gameData/EnemiesData.ts';
import Entity from './Entity.ts';
import Health from "../components/Health.ts";
import SineMovement from "../components/SineMovement.ts";
import SpreadWeapon from "../components/SpreadWeapon.ts";

/**
 * An enemy that goes down in a sine wave and shoots a fan of bullets.
 * Its health, movement and spread shot come from enemies.json (see SineEnemyData).
 */
export default class SineEnemy extends Entity {
    private static readonly FACING_DOWN_ANGLE: number = 90;
    private static readonly HIT_FLASH_COLOR: number = 0xffffff;
    private static readonly HIT_FLASH_DURATION: number = 50;
    private static readonly SHOOT_SOUND: string = 'sfx_laser2';
    private static readonly BULLET_DATA: BulletData = {
        width: 16,
        height: 6,
        color: 0x7cfc00,
        speed: 400,
        damage: 1,
    };

    private _shootTimerConfig: Phaser.Types.Time.TimerEventConfig;
    private _shootTimer: Phaser.Time.TimerEvent;

    public init(bulletsGroup: Phaser.Physics.Arcade.Group, data: SineEnemyData) {
        this.addComponent(new Health(data.health, this));
        this.addComponent(new SineMovement(data.movement));
        this.addComponent(new SpreadWeapon(bulletsGroup, SineEnemy.BULLET_DATA, data.spreadShot));

        // Listen once per enemy, not on every enable(): pooled enemies are reused many times
        this.getComponent(Health)?.on(Health.CHANGE_EVENT, this.onHealthChanged, this);

        this.angle = SineEnemy.FACING_DOWN_ANGLE;
        this.arcadeBody.setCircle(this.displayWidth / 2);

        this._shootTimerConfig = {
            delay: data.spreadShot.delay,
            callback: this.shoot,
            callbackScope: this,
            loop: true
        };
        this._shootTimer = this.scene.time.addEvent(this._shootTimerConfig);
    }

    public enable(x: number, y: number) {
        this.enableBody(true, x, y - this.displayHeight, true, true);
        this.getComponent(SineMovement)?.reset(x);
        this._shootTimer.reset(this._shootTimerConfig);

        // Restore health, in case the enemy is reused from the pool, without emitting events
        const health = this.getComponent(Health);
        health?.heal(health.max, false);
    }

    public disable() {
        this.disableBody(true, true);
        this._shootTimer.paused = true;
    }

    // Flashes white when hit. An enemy with no health left is recycled once the flash is over
    private onHealthChanged() {
        const isDead: boolean = (this.getComponent(Health)?.current ?? 0) <= 0;

        this.setTintFill(SineEnemy.HIT_FLASH_COLOR);
        if (isDead)
            this.disableBody();

        this.scene.time.delayedCall(SineEnemy.HIT_FLASH_DURATION, () => {
            this.clearTint();

            if (isDead)
                this.disable();
        });
    }

    private shoot() {
        this.getComponent(SpreadWeapon)?.shoot(this);
        this.scene.sound.play(SineEnemy.SHOOT_SOUND);
    }

    preUpdate(timeSinceLaunch: number, deltaTime: number) {
        super.preUpdate(timeSinceLaunch, deltaTime);

        // Recycle the enemy when it is out of screen
        if (this.y > this.scene.cameras.main.height + this.displayHeight) {
            this.disable();
            return;
        }

        this.getComponent(SineMovement)?.move(this, deltaTime);
    }
}
