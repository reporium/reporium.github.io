const gutter = 12;
const gap = 8;
const maxWidth = 288;
const viewport = window.visualViewport;
let activePanel: HTMLElement | undefined;
let frame = 0;

function positionPanel(panel: HTMLElement) {
  const trigger = panel.previousElementSibling;
  if (!(trigger instanceof HTMLButtonElement) || !trigger.getClientRects().length) {
    panel.hidePopover();
    return;
  }
  const badge = trigger.getBoundingClientRect();
  const left = (viewport?.offsetLeft ?? 0) + gutter;
  const top = (viewport?.offsetTop ?? 0) + gutter;
  const right = left + (viewport?.width ?? document.documentElement.clientWidth) - 2 * gutter;
  const bottom = top + (viewport?.height ?? document.documentElement.clientHeight) - 2 * gutter;
  if (badge.bottom < top || badge.top > bottom || badge.right < left || badge.left > right) {
    panel.hidePopover();
    return;
  }

  const width = Math.min(maxWidth, right - left);
  panel.style.setProperty('--license-width', `${width}px`);
  const below = bottom - badge.bottom - gap;
  const above = badge.top - top - gap;
  const contentHeight = Math.min(panel.scrollHeight + panel.offsetHeight - panel.clientHeight, 240);
  const onTop = contentHeight > below && above > below;
  panel.dataset.placement = onTop ? 'above' : 'below';
  panel.style.setProperty('--license-space', `${Math.max(0, onTop ? above : below)}px`);
  panel.style.setProperty('--license-edge', `${onTop ? badge.top - gap : badge.bottom + gap}px`);
  panel.style.setProperty('--license-left', `${Math.min(right - width, Math.max(left, badge.left))}px`);
}

document.addEventListener('toggle', (event) => {
  const panel = event.target;
  if (!(panel instanceof HTMLElement) || !panel.hasAttribute('data-license-panel')) return;
  if (panel.matches(':popover-open')) {
    activePanel = panel;
    positionPanel(panel);
  } else if (panel === activePanel) {
    activePanel = undefined;
  }
}, true);

function schedulePosition() {
  if (!activePanel || frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (activePanel?.matches(':popover-open')) positionPanel(activePanel);
  });
}

window.addEventListener('scroll', schedulePosition, { capture: true, passive: true });
window.addEventListener('resize', schedulePosition);
viewport?.addEventListener('scroll', schedulePosition);
viewport?.addEventListener('resize', schedulePosition);
