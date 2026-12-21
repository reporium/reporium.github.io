const gutter = 12;
const gap = 10;
const narrowWidth = 640;
const touchInput = window.matchMedia('(pointer: coarse)');
const viewport = window.visualViewport;
let activePanel: HTMLElement | undefined;
let outsidePanel: HTMLElement | undefined;
let frame = 0;

function positionPanel(panel: HTMLElement) {
  const trigger = panel.previousElementSibling;
  if (!(trigger instanceof HTMLButtonElement) || !trigger.getClientRects().length) {
    panel.hidePopover();
    return;
  }
  const viewportWidth = viewport?.width ?? document.documentElement.clientWidth;
  const viewportHeight = viewport?.height ?? document.documentElement.clientHeight;
  const left = (viewport?.offsetLeft ?? 0) + gutter;
  const top = (viewport?.offsetTop ?? 0) + gutter;
  const availableWidth = Math.max(1, viewportWidth - 2 * gutter);
  const right = left + availableWidth;
  const bottom = top + viewportHeight - 2 * gutter;
  panel.style.setProperty('--license-width', `${availableWidth}px`);
  const width = panel.getBoundingClientRect().width;

  if (viewportWidth <= narrowWidth || touchInput.matches) {
    panel.dataset.placement = 'bottom';
    panel.style.setProperty('--license-space', `${Math.max(0, viewportHeight * .68 - gutter)}px`);
    panel.style.setProperty('--license-edge', `${bottom}px`);
    panel.style.setProperty('--license-left', `${left + (availableWidth - width) / 2}px`);
    return;
  }

  const badge = trigger.getBoundingClientRect();
  if (badge.bottom < top || badge.top > bottom || badge.right < left || badge.left > right) {
    panel.hidePopover();
    return;
  }

  const below = bottom - badge.bottom - gap;
  const above = badge.top - top - gap;
  const content = panel.querySelector<HTMLElement>('[data-license-content]');
  const contentHeight = panel.offsetHeight + (content ? content.scrollHeight - content.clientHeight : 0);
  const onTop = contentHeight > below && above > below;
  const panelLeft = Math.min(right - width, Math.max(left, badge.left));
  const notch = badge.left + badge.width / 2 - panelLeft;
  panel.dataset.placement = onTop ? 'above' : 'below';
  panel.style.setProperty('--license-space', `${Math.max(0, onTop ? above : below)}px`);
  panel.style.setProperty('--license-edge', `${onTop ? badge.top - gap : badge.bottom + gap}px`);
  panel.style.setProperty('--license-left', `${panelLeft}px`);
  panel.style.setProperty('--license-notch', `${Math.min(width - 14, Math.max(14, notch))}px`);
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

// Native light dismissal can expose a repository card before its click is dispatched.
document.addEventListener('pointerdown', (event) => {
  outsidePanel = undefined;
  if (event.button !== 0 || !activePanel?.matches(':popover-open')) return;
  if (event.target instanceof Element && event.target.closest('[data-license-disclosure]')) return;
  const bounds = activePanel.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom) outsidePanel = activePanel;
}, true);

document.addEventListener('click', (event) => {
  const dismiss = outsidePanel;
  outsidePanel = undefined;
  if (!dismiss || event.detail === 0) return;
  event.preventDefault();
  event.stopPropagation();
  if (dismiss.matches(':popover-open')) dismiss.hidePopover();
}, true);

function schedulePosition(event: Event) {
  if (!activePanel || frame) return;
  if (event.target instanceof Node && activePanel.contains(event.target)) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (activePanel?.matches(':popover-open')) positionPanel(activePanel);
  });
}

window.addEventListener('scroll', schedulePosition, { capture: true, passive: true });
window.addEventListener('resize', schedulePosition);
viewport?.addEventListener('scroll', schedulePosition);
viewport?.addEventListener('resize', schedulePosition);
touchInput.addEventListener('change', schedulePosition);
