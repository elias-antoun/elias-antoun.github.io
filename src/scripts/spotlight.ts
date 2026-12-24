/**
 * One listener per grid. Each card gets the cursor in its own coordinates, so
 * a card still glows at the edge nearest a cursor that is over its neighbour.
 * Adapted from ui lab's spotlight-card (MIT, see src/lab/LICENSE).
 */
document.querySelectorAll<HTMLElement>('[data-spotlight]').forEach((grid) => {
  const cards = [...grid.querySelectorAll<HTMLElement>('.card')];
  let frame = 0;

  grid.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      // Read every box before writing any style, so the grid lays out once.
      const boxes = cards.map((card) => card.getBoundingClientRect());
      cards.forEach((card, i) => {
        card.style.setProperty('--x', `${event.clientX - boxes[i].left}px`);
        card.style.setProperty('--y', `${event.clientY - boxes[i].top}px`);
      });
      grid.dataset.lit = '';
    });
  });
  grid.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    delete grid.dataset.lit;
  });
});
