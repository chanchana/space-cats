import { Entity } from './entity.js';

// Decoration: loops its idle animation and never moves by itself.
export class Deco extends Entity {
  constructor(def, options) {
    super(def, options);
    this.animTime = Math.random() * 10; // copies should not sway in step
  }
}
