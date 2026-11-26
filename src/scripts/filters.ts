/**
 * Filters on the home page.
 * - Menu: "Made at" chips, one place at a time. "All" (or pressing the chosen chip again) shows everything.
 * - Drinks: kitchen requests, any combination.
 *     走冰 / No ice (non-fiction): non-fiction books only
 *     少甜 / Less sweet (recommended): books I recommend only
 * Choices are remembered for the browser tab.
 */
const STORAGE_KEY = 'cct-filters';

const FLAGS = ['non-fiction', 'recommended'] as const;
type Flag = (typeof FLAGS)[number];

/** How each request is described in the "Showing ..." line. */
const FLAG_TEXT: Record<Flag, string> = {
  'non-fiction': 'non-fiction',
  recommended: 'my recommendations',
};

interface FilterState {
  /** The one chosen "Made at" place, or null for all. */
  made: string | null;
  flags: Flag[];
}

const isFlag = (value: unknown): value is Flag => FLAGS.includes(value as Flag);

function load(): FilterState {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') as { made?: unknown; flags?: unknown };
    return {
      made: typeof parsed.made === 'string' && parsed.made ? parsed.made : null,
      // Older visits stored other requests; only today's are kept.
      flags: Array.isArray(parsed.flags) ? parsed.flags.filter(isFlag) : [],
    };
  } catch {
    return { made: null, flags: [] };
  }
}

let state = load();

function save() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be blocked. Filters still work for this page.
  }
}

function setStatus(box: HTMLElement | null, active: boolean, text: string) {
  if (!box) return;
  const status = box.querySelector<HTMLElement>('[data-filter-status]');
  if (status) status.textContent = active ? text : '';
  box.querySelector<HTMLElement>('[data-filter-clear]')?.toggleAttribute('hidden', !active);
}

function applyMenu() {
  const box = document.querySelector<HTMLElement>('[data-filters="menu"]');
  if (!box) return;

  // The "All" chip has an empty value.
  box.querySelectorAll<HTMLButtonElement>('[data-filter-made]').forEach((button) => {
    const value = button.dataset.filterMade ?? '';
    button.setAttribute('aria-pressed', String(value === '' ? state.made === null : state.made === value));
  });

  let total = 0;
  let shown = 0;
  document.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
    const visible = state.made === null || state.made === card.dataset.madeAt;
    card.hidden = !visible;

    // Count each dish once: Today's Sets repeats dishes from the sections below.
    if (card.closest('[data-menu-section]')) {
      total += 1;
      if (visible) shown += 1;
    }
  });

  setStatus(box, state.made !== null, `Showing ${shown} of ${total} items.`);
}

function applyDrinks() {
  const box = document.querySelector<HTMLElement>('[data-filters="drinks"]');
  if (!box) return;

  box.querySelectorAll<HTMLButtonElement>('[data-filter-flag]').forEach((button) => {
    button.setAttribute('aria-pressed', String(state.flags.includes(button.dataset.filterFlag as Flag)));
  });

  const nonFictionOnly = state.flags.includes('non-fiction');
  const recommendedOnly = state.flags.includes('recommended');

  let total = 0;
  let shown = 0;
  document.querySelectorAll<HTMLElement>('[data-drink]').forEach((drink) => {
    const visible =
      !(nonFictionOnly && drink.dataset.nonFiction !== 'true') &&
      !(recommendedOnly && drink.dataset.recommended !== 'true');
    drink.hidden = !visible;
    total += 1;
    if (visible) shown += 1;
  });

  const chosen = FLAGS.filter((flag) => state.flags.includes(flag)).map((flag) => FLAG_TEXT[flag]);
  setStatus(
    box,
    chosen.length > 0,
    `Showing ${shown} of ${total} ${total === 1 ? 'drink' : 'drinks'}: ${chosen.join(' and ')}.`,
  );
}

function apply() {
  applyMenu();
  applyDrinks();

  // "Nothing here" notes for groups the filters emptied.
  document.querySelectorAll<HTMLElement>('[data-filter-group]').forEach((group) => {
    const anyVisible = group.querySelector('[data-card]:not([hidden]), [data-drink]:not([hidden])');
    group.querySelector<HTMLElement>('[data-empty]')?.toggleAttribute('hidden', Boolean(anyVisible));
  });
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('[data-filter-made], [data-filter-flag], [data-filter-clear]');
  if (!button) return;

  const made = button.getAttribute('data-filter-made');
  const flag = button.dataset.filterFlag;
  if (made !== null) {
    // One place at a time. "All", or the chosen place pressed again, clears it.
    state = { ...state, made: made === '' || made === state.made ? null : made };
  } else if (isFlag(flag)) {
    const flags = state.flags.includes(flag) ? state.flags.filter((item) => item !== flag) : [...state.flags, flag];
    state = { ...state, flags };
  } else if (button.closest<HTMLElement>('[data-filters]')?.dataset.filters === 'drinks') {
    state = { ...state, flags: [] };
  } else {
    state = { ...state, made: null };
  }

  save();
  apply();
});

document.addEventListener('astro:page-load', apply);
apply();

export {};
