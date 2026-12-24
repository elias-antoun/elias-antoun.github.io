/**
 * One listener per grid. Each card gets the cursor in its own coordinates, so
 * a card still glows at the edge nearest a cursor that is over its neighbour.
 * Adapted from ui lab's spotlight-card (MIT, see src/lab/LICENSE).
 */

/** The light's radius in global.css; a card further away than this shows none. */
const REACH = 300;

document.querySelectorAll<HTMLElement>('[data-spotlight]').forEach((grid) => {
  const cards = [...grid.querySelectorAll<HTMLElement>('.card')].map((card) => {
    const glow = document.createElement('span');
    glow.className = 'card-glow';
    glow.ariaHidden = 'true';
    glow.hidden = true;
    const light = glow.appendChild(document.createElement('span'));
    card.append(glow);
    return { card, glow, light };
  });
  let frame = 0;
  let x = 0;
  let y = 0;

  grid.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    x = event.clientX;
    y = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      // Read every box before writing any style, so the grid lays out once.
      const boxes = cards.map(({ card }) => card.getBoundingClientRect());
      cards.forEach(({ glow, light }, i) => {
        const { left, right, top, bottom } = boxes[i];
        const near = x > left - REACH && x < right + REACH && y > top - REACH && y < bottom + REACH;
        if (glow.hidden === near) glow.hidden = !near;
        if (near) light.style.transform = `translate(${x - left}px, ${y - top}px)`;
      });
      if (!('lit' in grid.dataset)) grid.dataset.lit = '';
    });
  });
  grid.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    delete grid.dataset.lit;
  });
});
