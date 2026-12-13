import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';

new Phaser.Game({
  type: Phaser.AUTO,
  width: 480,
  height: 320,
  pixelArt: true,
  scene: [BootScene],
});
