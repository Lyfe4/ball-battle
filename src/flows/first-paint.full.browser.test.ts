// A first visit paints its real frame once, at 1920 x 1080 (ADR 0087, first-paint-flow.ts): Play,
// Balls and Friends each show in the font, the canvas at its laid-out size, and nothing moves.
import { describe, it } from 'vitest';
import {
  checkFirstPaint,
  checkNewDeviceFirstPaint,
  checkSlowDesignsFirstPaint,
  checkSlowManualFirstPaint,
} from './first-paint-flow.ts';

describe('the first paint', () => {
  it('shows Play once, in its place', async () => {
    await checkFirstPaint('', 'Play');
  });

  it('shows Balls once, in its place', async () => {
    await checkFirstPaint('?view=manual', 'Balls');
  });

  it('shows Balls once its code has come, however slow', async () => {
    await checkSlowManualFirstPaint(2500);
  });

  it('shows Play once the balls’ designs have come, however slow', async () => {
    await checkSlowDesignsFirstPaint('', 2500);
  });

  it('shows a lineup once the balls’ designs have come, however slow', async () => {
    await checkSlowDesignsFirstPaint('?mode=bo3&fmt=blind&step=lineup', 2500);
  });

  it('shows Friends once, in its place', async () => {
    await checkFirstPaint('?view=friends', 'Friends');
  });

  // Last: it leaves this file's device new (ADR 0090).
  it('shows a brand-new device’s Play once, in its place, and leaves it new', async () => {
    await checkNewDeviceFirstPaint();
  });
});
