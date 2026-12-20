// Keyboard and mouse input: held keys for flight, tapped keys for one-shot actions,
// and pointer steering that blends with the keys instead of fighting them.
export function createInput(canvas) {
  const held = new Set();
  const tapped = new Set();
  const pointer = { x: 0.5, y: 0.5, active: false, down: false };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (!event.repeat) tapped.add(key);
    held.add(key);
  });
  window.addEventListener("keyup", (event) => held.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => held.clear());

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width;
    pointer.y = (event.clientY - rect.top) / rect.height;
    pointer.active = true;
  });
  canvas.addEventListener("pointerdown", () => { pointer.down = true; tapped.add(" "); });
  window.addEventListener("pointerup", () => { pointer.down = false; });

  return {
    held, pointer,
    isDown(...keys) { return keys.some((key) => held.has(key)); },
    wasTapped(...keys) { return keys.some((key) => tapped.has(key)); },
    endFrame() { tapped.clear(); },
  };
}

// Roll and pitch demand in [-1, 1]: keys win, the mouse fills in when keys are quiet.
export function readStickDemand(input) {
  let roll = 0;
  let pitch = 0;
  if (input.isDown("a", "arrowleft")) roll -= 1;
  if (input.isDown("d", "arrowright")) roll += 1;
  if (input.isDown("arrowup")) pitch += 1;
  if (input.isDown("arrowdown")) pitch -= 1;
  if (roll === 0 && input.pointer.active) {
    const offset = (input.pointer.x - 0.5) * 2;
    if (Math.abs(offset) > 0.14) roll = Math.max(-1, Math.min(1, offset * 1.5));
  }
  if (pitch === 0 && input.pointer.active) {
    const offset = (0.52 - input.pointer.y) * 2;
    if (Math.abs(offset) > 0.16) pitch = Math.max(-1, Math.min(1, offset * 1.4));
  }
  return { roll, pitch };
}
