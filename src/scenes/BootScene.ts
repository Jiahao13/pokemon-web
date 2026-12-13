import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.add
      .text(240, 160, 'Pokémon Web', { fontSize: '24px', color: '#ffffff' })
      .setOrigin(0.5);
  }
}
