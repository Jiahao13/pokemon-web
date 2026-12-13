import Phaser from 'phaser';

export const COLORS = {
  panel: 0xf8f6ec,
  panelEdge: 0x34364c,
  panelInner: 0xb4b6c8,
  text: '#2a2c3c',
  white: '#ffffff',
  hpGreen: 0x3fcf5a,
  hpYellow: 0xf2c93a,
  hpRed: 0xe0463f,
};

/** Texte net : rendu à deux fois la taille puis réduit, pour rester lisible une fois la page agrandie. */
export function label(
  scene: Phaser.Scene, x: number, y: number, str: string,
  opts: { size?: number; color?: string; width?: number; bold?: boolean } = {},
): Phaser.GameObjects.Text {
  const size = opts.size ?? 8;
  const t = scene.add.text(x, y, str, {
    fontFamily: 'Trebuchet MS, Verdana, sans-serif',
    fontSize: `${size * 2}px`,
    fontStyle: opts.bold ? 'bold' : 'normal',
    color: opts.color ?? COLORS.text,
    wordWrap: opts.width ? { width: opts.width * 2 } : undefined,
    lineSpacing: 2,
  });
  t.setScale(0.5);
  return t;
}

export function panel(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.panelEdge, 1).fillRoundedRect(x, y, w, h, 4);
  g.fillStyle(COLORS.panelInner, 1).fillRoundedRect(x + 1, y + 1, w - 2, h - 2, 3);
  g.fillStyle(COLORS.panel, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 3);
  return g;
}

/** Barre de PV : verte, puis jaune sous 50 %, rouge sous 20 %. */
export class HpBar {
  private g: Phaser.GameObjects.Graphics;
  private shown: number;

  constructor(private scene: Phaser.Scene, private x: number, private y: number, private w: number, ratio: number) {
    this.g = scene.add.graphics();
    this.shown = ratio;
    this.draw();
  }

  set(ratio: number): void {
    this.scene.tweens.addCounter({
      from: this.shown, to: ratio, duration: 350,
      onUpdate: (tw) => { this.shown = tw.getValue() ?? ratio; this.draw(); },
    });
  }

  private draw(): void {
    const r = Math.max(0, Math.min(1, this.shown));
    const color = r > 0.5 ? COLORS.hpGreen : r > 0.2 ? COLORS.hpYellow : COLORS.hpRed;
    this.g.clear();
    this.g.fillStyle(0x34364c, 1).fillRoundedRect(this.x, this.y, this.w, 6, 3);
    this.g.fillStyle(0x6c6e84, 1).fillRoundedRect(this.x + 1, this.y + 1, this.w - 2, 4, 2);
    if (r > 0) {
      this.g.fillStyle(color, 1).fillRoundedRect(this.x + 1, this.y + 1, Math.max(2, (this.w - 2) * r), 4, 2);
      this.g.fillStyle(0xffffff, 0.35).fillRect(this.x + 2, this.y + 1, Math.max(1, (this.w - 4) * r), 1);
    }
  }

  destroy(): void {
    this.g.destroy();
  }
}

/** Décor de combat : ciel, prairie, deux estrades. */
export function battleBackground(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  for (let y = 0; y < 120; y++) {
    const t = y / 120;
    const r = Math.round(120 + 90 * t), gg = Math.round(190 + 40 * t), b = Math.round(245 - 10 * t);
    g.fillStyle((r << 16) | (gg << 8) | b, 1).fillRect(0, y, 320, 1);
  }
  g.fillStyle(0x7fcf55, 1).fillRect(0, 96, 320, 90);
  g.fillStyle(0x6bbd45, 1).fillRect(0, 96, 320, 3);
  g.fillStyle(0x8ad85f, 1);
  for (let i = 0; i < 40; i++) g.fillRect((i * 53) % 320, 100 + ((i * 37) % 70), 3, 1);
  g.fillStyle(0xe8f4ff, 1).fillEllipse(40, 28, 46, 12).fillEllipse(70, 22, 36, 10).fillEllipse(250, 38, 54, 12);
  const platform = (x: number, y: number, w: number) => {
    g.fillStyle(0x4a8a35, 1).fillEllipse(x, y + 4, w, w * 0.3);
    g.fillStyle(0x9be06a, 1).fillEllipse(x, y, w, w * 0.3);
    g.fillStyle(0xb8f088, 1).fillEllipse(x, y - 1, w * 0.8, w * 0.2);
  };
  platform(244, 86, 96);
  platform(78, 156, 120);
}
