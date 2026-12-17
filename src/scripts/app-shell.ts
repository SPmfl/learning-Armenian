import { applyI18n, getLang, setLang, t } from '../lib/i18n';
import { createStore, THEME_KEY } from '../lib/progress';
import type { Lang, Theme } from '../lib/types';

const root = document.documentElement;
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Ruta de la app sin el `base`, para comparar con `data-nav-link`. */
function appPath(pathname: string): string {
  const stripped = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const trimmed = stripped.replace(/\/$/, '');
  return trimmed === '' ? '/' : trimmed;
}

const initialLang = getLang();
if (initialLang !== 'es') {
  root.dataset.lang = initialLang;
  root.lang = initialLang;
}
applyI18n(document);

const current = appPath(location.pathname);
document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]').forEach((link) => {
  const target = link.dataset.navLink ?? '';
  const active =
    target === '/' ? current === '/' : current === target || current.startsWith(`${target}/`);
  if (active) link.setAttribute('aria-current', 'page');
});

/* ---------- navegación móvil ---------- */

const navToggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
const navOverlay = document.querySelector<HTMLElement>('[data-nav-overlay]');
const navPanel = navOverlay?.querySelector<HTMLElement>('.site-nav');

if (navToggle && navOverlay && navPanel) {
  const toggle = navToggle;
  const overlay = navOverlay;
  const panel = navPanel;
  const closeButton = overlay.querySelector<HTMLButtonElement>('[data-nav-close]');
  const desktop = window.matchMedia('(min-width: 1024px)');
  const background = [
    document.querySelector<HTMLElement>('.brand'),
    document.querySelector<HTMLElement>('.header-tools'),
    toggle,
    document.querySelector<HTMLElement>('main'),
    document.querySelector<HTMLElement>('.site-footer'),
    document.querySelector<HTMLElement>('.skip-link'),
  ].filter((el): el is HTMLElement => el !== null);
  let menuOpen = false;

  function paintMenuLabels(): void {
    toggle.setAttribute(
      'aria-label',
      t(menuOpen ? 'nav.menu.close' : 'nav.menu.open', getLang()),
    );
    if (menuOpen) panel.setAttribute('aria-label', t('nav.menu.label', getLang()));
  }

  function setMenuOpen(open: boolean, { restoreFocus = true } = {}): void {
    if (open && desktop.matches) return;
    if (open === menuOpen) return;
    menuOpen = open;

    if (open) {
      overlay.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      root.classList.add('nav-open');
      overlay.inert = false;
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      paintMenuLabels();
      background.forEach((el) => {
        el.inert = true;
      });
      requestAnimationFrame(() => {
        if (!menuOpen) return;
        const target =
          panel.querySelector<HTMLAnchorElement>('a[aria-current="page"]') ??
          panel.querySelector<HTMLAnchorElement>('a');
        target?.focus();
      });
    } else {
      overlay.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      root.classList.remove('nav-open');
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
      paintMenuLabels();
      background.forEach((el) => {
        el.inert = false;
      });
      overlay.inert = !desktop.matches;
      if (restoreFocus) toggle.focus();
    }
  }

  function panelFocusables(): HTMLElement[] {
    return Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
  }

  toggle.addEventListener('click', () => {
    setMenuOpen(!menuOpen);
  });

  closeButton?.addEventListener('click', () => {
    setMenuOpen(false);
  });

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) setMenuOpen(false);
  });

  panel.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((link) => {
    link.addEventListener('click', () => {
      setMenuOpen(false, { restoreFocus: false });
    });
  });

  document.addEventListener('keydown', (event) => {
    if (!menuOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }

    if (event.key !== 'Tab') return;
    const focusables = panelFocusables();
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !panel.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  desktop.addEventListener('change', () => {
    setMenuOpen(false, { restoreFocus: false });
    overlay.inert = !desktop.matches;
  });

  window.addEventListener('hy:lang-changed', paintMenuLabels);

  overlay.inert = !desktop.matches;
  paintMenuLabels();
}

const store = createStore();

/* ---------- tema ---------- */

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const themeButton = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
const themeLabel = document.querySelector<HTMLElement>('[data-theme-label]');

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

function resolveTheme(theme: Theme): 'light' | 'dark' {
  return theme === 'auto' ? (prefersDark.matches ? 'dark' : 'light') : theme;
}

function paintTheme(theme: Theme): void {
  root.dataset.theme = resolveTheme(theme);
  if (themeLabel) themeLabel.textContent = t(`settings.theme.${theme}`, getLang());
  if (themeButton) themeButton.setAttribute('aria-pressed', String(theme !== 'auto'));
}

themeButton?.addEventListener('click', () => {
  const order: Theme[] = ['auto', 'light', 'dark'];
  const next = order[(order.indexOf(readTheme()) + 1) % order.length];
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* almacenamiento no disponible */
  }
  paintTheme(next);
});

prefersDark.addEventListener('change', () => {
  if (readTheme() === 'auto') paintTheme('auto');
});

/* ---------- idioma ---------- */

const langButton = document.querySelector<HTMLButtonElement>('[data-lang-toggle]');

function paintLangButton(lang: Lang): void {
  if (langButton) langButton.textContent = lang === 'es' ? 'EN' : 'ES';
}

langButton?.addEventListener('click', () => {
  const next: Lang = root.dataset.lang === 'en' ? 'es' : 'en';
  setLang(next);
  paintLangButton(next);
  paintTheme(readTheme());
  refreshStreak();
});

/* ---------- racha ---------- */

const streak = document.querySelector<HTMLElement>('[data-streak]');
const streakCounts = document.querySelectorAll<HTMLElement>('[data-streak-count]');

function refreshStreak(): void {
  const days = store.read().stats.streakDays;
  streakCounts.forEach((node) => {
    node.textContent = String(days);
  });
  if (streak) streak.hidden = days === 0;
}

/* ---------- favoritas ---------- */

const starButtons = document.querySelectorAll<HTMLButtonElement>('[data-star]');

function paintStars(): void {
  const state = store.read();
  starButtons.forEach((button) => {
    const key = button.dataset.star ?? '';
    const marked = state.starred.includes(key);
    button.setAttribute('aria-pressed', String(marked));
    button.textContent = marked ? '★' : '☆';
    button.setAttribute('aria-label', t(marked ? 'star.remove' : 'star.add', getLang()));
  });
}

starButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const key = button.dataset.star ?? '';
    store.update((state) => {
      const index = state.starred.indexOf(key);
      if (index >= 0) state.starred.splice(index, 1);
      else state.starred.push(key);
    });
  });
});

/* ---------- aviso de persistencia ---------- */

const warning = document.querySelector<HTMLElement>('[data-progress-warning]');
if (warning && !store.persistent) {
  warning.hidden = false;
  warning.title = t('progress.memoryUnavailable', getLang());
}

paintTheme(readTheme());
paintLangButton(getLang());
store.subscribe(refreshStreak);
store.subscribe(paintStars);
refreshStreak();
paintStars();
window.addEventListener('hy:lang-changed', () => {
  refreshStreak();
  paintStars();
});
