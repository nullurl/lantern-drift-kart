// Keyboard + mouse input. Holding the mouse steers the kart toward the
// pointer and keeps the throttle open, so the game is playable either way.
export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { down: false, x: 640, y: 300 };
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => { mouse.down = true; move(e); });
  addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('pointermove', move);
  function move(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }
  let itemQueued = false;
  addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'KeyE') itemQueued = true; });
  canvas.addEventListener('dblclick', () => { itemQueued = true; });

  return {
    read(playerScreenAngle) {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      let steer = (right ? 1 : 0) - (left ? 1 : 0);
      let throttle = keys.has('ArrowUp') || keys.has('KeyW');
      if (mouse.down) {
        throttle = true;
        const want = Math.atan2(mouse.y - 360, mouse.x - 640);
        let diff = want - playerScreenAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, diff * 2.2));
      }
      const useItem = itemQueued;
      itemQueued = false;
      return {
        throttle,
        brake: keys.has('ArrowDown') || keys.has('KeyS'),
        steer,
        drift: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK'),
        useItem,
        anyKey: keys.size > 0 || mouse.down,
      };
    },
  };
}
