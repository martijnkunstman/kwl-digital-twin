// Deterministic Park-Miller LCG shared across procedural builders.
export class SeededRandom {
 constructor(seed = 1) {
  this.seed = seed
 }

 next() {
  this.seed = (this.seed * 16807) % 2147483647
  return this.seed / 2147483647
 }

 range(min, max) {
  return min + this.next() * (max - min)
 }

 pick(items) {
  return items[Math.floor(this.next() * items.length)]
 }
}
