const STEPS = { ArrowLeft: -1, ArrowRight: 1 };
const TAB_LINK_SELECTOR = '[data-tab] > * > a';

/**
 * Left and Right arrows select the previous or next tab and show its panel.
 *
 * Foundation binds a keydown handler to a tab once that tab was activated. On an arrow it moves
 * focus without showing the panel, and on any key it changes which panel is `aria-hidden`. This
 * listens in the capture phase and removes that handler before it can run. Enter and Space use
 * Foundation's delegated handler, which stays.
 */
function onTabKeydown(event) {
    const tab = event.target.closest && event.target.closest(TAB_LINK_SELECTOR);

    if (!tab) return;

    $(tab).off('keydown');

    const step = STEPS[event.key];

    // Arrow keys belong to the tab pattern only; a tab link without the role keeps its native keys
    if (tab.getAttribute('role') !== 'tab' || !step || event.altKey || event.ctrlKey || event.metaKey) return;

    const tabs = Array.from(tab.closest('[data-tab]').querySelectorAll('[role="tab"]'));
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];

    event.preventDefault();
    next.focus();
    next.click();
}

export default function () {
    document.addEventListener('keydown', onTabKeydown, true);
}
