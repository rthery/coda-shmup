export type SineMovementData = {
    speed: number;          // Descent, in pixels per millisecond (same unit as Movement)
    amplitude: number;      // Width of the swing on each side of the vertical line, in pixels
    frequency: number;      // Number of full swings (back and forth) per second
}
