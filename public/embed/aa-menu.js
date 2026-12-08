/**
 * Arab Academy Menu Embed Widget  v1.0.0
 * ----------------------------------------
 * Drop two lines into any page and get a live-updating navigation menu
 * controlled entirely from the Arab Academy admin panel.
 *
 * Usage:
 *   <div data-aa-menu
 *        data-api="https://api.arabacademy.com"
 *        data-site="https://arabacademy.com"
 *        data-location="header_main"
 *        data-dir="ltr"
 *        data-accent="#9C2444"></div>
 *   <script src="https://arabacademy.com/embed/aa-menu.js" defer></script>
 *
 * data-api      : Base URL of the Laravel API  (required)
 * data-site     : Base URL of the main website (required, for resolving relative paths)
 * data-location : Menu location slug (default: "header_main")
 * data-dir      : "ltr" | "rtl"  (default: "ltr")
 * data-accent   : CSS color string for the brand accent (default: "#9C2444")
 * data-theme    : "light" | "dark" | "auto"  (default: "auto")
 */
(function () {
  'use strict';

  // ── Security: same allow-list as the backend sanitizeUrl() ───────────────
  var SAFE_URL = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i;

  // ── CSS injected into the Shadow DOM ─────────────────────────────────────
  var BASE_CSS = [
    ':host{display:block;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}',
    ':host([hidden]){display:none}',
    '*,*::before,*::after{box-sizing:border-box}',

    /* Tokens */
    'nav{--accent:#9C2444;--text:#1f2937;--text-muted:#6b7280;--bg:#fff;--border:#e5e7eb;--radius:10px;',
    '    --shadow:0 8px 24px rgba(0,0,0,.10);--speed:.18s;',
    '    background:var(--bg);position:relative}',

    /* Dark mode */
    '@media(prefers-color-scheme:dark){nav{--text:#f9fafb;--text-muted:#9ca3af;--bg:#111827;--border:#374151}}',
    'nav[data-theme=light]{--text:#1f2937;--text-muted:#6b7280;--bg:#fff;--border:#e5e7eb}',
    'nav[data-theme=dark]{--text:#f9fafb;--text-muted:#9ca3af;--bg:#111827;--border:#374151}',

    /* Root row */
    'ul{list-style:none;margin:0;padding:0}',
    '.root-ul{display:flex;flex-wrap:wrap;gap:2px;align-items:center;padding:0 4px}',

    /* Items */
    'li{position:relative}',

    /* Links & headings */
    'a,.lbl{',
    '  display:inline-flex;align-items:center;gap:5px;',
    '  padding:8px 12px;border-radius:var(--radius);',
    '  color:var(--text);text-decoration:none;',
    '  font-size:14px;font-weight:500;line-height:1.3;',
    '  transition:background var(--speed),color var(--speed);',
    '  cursor:pointer;white-space:nowrap',
    '}',
    'a:hover,a:focus-visible{color:var(--accent);background:rgba(128,128,128,.08);outline:none}',
    'a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
    '.lbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;',
    '     color:var(--text-muted);cursor:default;padding:6px 12px}',

    /* Badges */
    '.badge{display:inline-block;font-size:10px;font-weight:700;line-height:1;',
    '       background:var(--accent);color:#fff;border-radius:99px;padding:2px 7px;',
    '       margin-inline-start:4px;vertical-align:middle}',

    /* Icon */
    '.icon{font-size:16px;line-height:1;flex-shrink:0}',

    /* ── Dropdown ── */
    '.has-sub{position:relative}',
    '.has-sub>a::after{content:"▾";font-size:10px;margin-inline-start:4px;opacity:.6}',
    '.sub{',
    '  display:none;position:absolute;',
    '  inset-inline-start:0;top:calc(100% + 4px);',
    '  min-width:220px;',
    '  background:var(--bg);border:1px solid var(--border);',
    '  border-radius:var(--radius);box-shadow:var(--shadow);',
    '  padding:6px;z-index:9999;',
    '}',
    /* Nested dropdown */
    '.sub .has-sub>a::after{content:"▸"}',
    '.sub .sub{inset-inline-start:100%;top:-6px;min-width:200px}',
    '[dir=rtl] .sub .sub{inset-inline-start:auto;inset-inline-end:100%}',

    /* Show on hover + keyboard focus */
    '.has-sub:hover>.sub,.has-sub:focus-within>.sub{display:block}',

    /* Dropdown link styles */
    '.sub a,.sub .lbl{display:flex;border-radius:8px;padding:8px 10px;font-size:13.5px}',
    '.sub a:hover,.sub a:focus-visible{color:var(--accent);background:rgba(128,128,128,.08)}',

    /* Description under link */
    '.desc{display:block;font-size:11.5px;color:var(--text-muted);margin-top:1px;white-space:normal}',

    /* ── Mobile burger ── */
    '.burger{display:none;background:none;border:0;padding:8px;cursor:pointer;color:var(--text);font-size:22px;line-height:1}',
    '.burger:focus-visible{outline:2px solid var(--accent);border-radius:4px}',

    /* Mobile breakpoint */
    '@media(max-width:768px){',
    '  .burger{display:flex;align-items:center;justify-content:center}',
    '  .root-ul{display:none;flex-direction:column;align-items:stretch;',
    '           padding:8px;border-top:1px solid var(--border)}',
    '  nav.open .root-ul{display:flex}',
    '  .has-sub:hover>.sub,.has-sub:focus-within>.sub{display:block}',
    '  .sub{position:static;box-shadow:none;border:0;border-inline-start:2px solid var(--border);',
    '       border-radius:0;margin-inline-start:12px;min-width:0}',
    '  .sub .sub{margin-inline-start:12px}',
    '}'
  ].join('');

  // ── Sanitise a URL before putting it in href ──────────────────────────────
  function sanitiseUrl(raw, siteBase) {
    if (!raw || raw === '#') return '#';
    if (SAFE_URL.test(raw)) {
      // Relative path → make absolute
      if (raw.charAt(0) === '/') {
        return (siteBase || '').replace(/\/$/, '') + raw;
      }
      return raw;
    }
    return '#'; // blocked: javascript:, data:, //evil.com, etc.
  }

  // ── Build <ul> tree recursively ───────────────────────────────────────────
  function buildList(items, siteBase, isRoot) {
    var ul = document.createElement('ul');
    ul.className = isRoot ? 'root-ul' : 'sub';

    items.forEach(function (item) {
      if (!item || (!item.title && !item.is_heading)) return; // skip empty

      var li = document.createElement('li');
      var hasChildren = Array.isArray(item.children) && item.children.length > 0;
      if (hasChildren) li.className = 'has-sub';

      // ── Heading (non-link label inside dropdown) ──
      if (item.is_heading || (!item.url && !hasChildren)) {
        var span = document.createElement('span');
        span.className = 'lbl';
        appendContent(span, item);
        li.appendChild(span);
      } else {
        // ── Anchor ──
        var a = document.createElement('a');
        a.href = sanitiseUrl(item.url, siteBase);
        if (item.target === '_blank') {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        appendContent(a, item);
        li.appendChild(a);
      }

      // ── Children ──
      if (hasChildren) {
        li.appendChild(buildList(item.children, siteBase, false));
      }

      ul.appendChild(li);
    });

    return ul;
  }

  // ── Populate element with icon + title + badge + description ─────────────
  function appendContent(el, item) {
    if (item.icon) {
      var iconEl = document.createElement('span');
      // Only allow printable characters (emoji / icon name text shown as text)
      iconEl.className = 'icon';
      iconEl.setAttribute('aria-hidden', 'true');
      iconEl.textContent = item.icon.substring(0, 20); // cap length
      el.appendChild(iconEl);
    }

    var titleText = document.createTextNode(String(item.title || ''));
    el.appendChild(titleText);

    if (item.badge) {
      var badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = String(item.badge).substring(0, 30);
      el.appendChild(badge);
    }

    if (item.description && !item.is_heading) {
      var desc = document.createElement('span');
      desc.className = 'desc';
      desc.textContent = String(item.description).substring(0, 120);
      el.appendChild(desc);
    }
  }

  // ── Mount one widget instance ─────────────────────────────────────────────
  function mount(host) {
    var apiBase  = (host.dataset.api  || '').replace(/\/$/, '');
    var siteBase = (host.dataset.site || '').replace(/\/$/, '');
    var location = host.dataset.location || 'header_main';
    var dir      = host.dataset.dir      || 'ltr';
    var accent   = host.dataset.accent   || '#9C2444';
    var theme    = host.dataset.theme    || 'auto';

    // ── Build Shadow DOM ──
    var shadow = host.attachShadow({ mode: 'open' });

    var style = document.createElement('style');
    // Sanitise accent: only allow safe CSS colour values
    var safeAccent = /^#[0-9a-fA-F]{3,8}$|^rgb\(|^hsl\(/.test(accent)
      ? accent
      : '#9C2444';
    style.textContent = BASE_CSS + ':host{--accent:' + safeAccent + '}';
    shadow.appendChild(style);

    var nav = document.createElement('nav');
    nav.setAttribute('dir', dir === 'rtl' ? 'rtl' : 'ltr');
    if (theme !== 'auto') nav.dataset.theme = theme;

    // Burger button (shown on mobile)
    var burger = document.createElement('button');
    burger.className = 'burger';
    burger.type = 'button';
    burger.setAttribute('aria-label', 'Toggle navigation menu');
    burger.setAttribute('aria-expanded', 'false');
    burger.textContent = '☰';
    burger.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(isOpen));
      burger.textContent = isOpen ? '✕' : '☰';
    });
    nav.appendChild(burger);

    shadow.appendChild(nav);

    // ── Fetch menu data ──
    var url = apiBase + '/api/v1/public/menus/' + encodeURIComponent(location);

    fetch(url, { credentials: 'omit' }) // public endpoint — no cookies needed
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        if (!json.success || !json.data || !Array.isArray(json.data.items)) return;
        nav.appendChild(buildList(json.data.items, siteBase, true));
      })
      .catch(function (err) {
        // Silent fail — the host page must not break if the API is unreachable
        if (typeof console !== 'undefined') {
          console.warn('[aa-menu] Could not load menu "' + location + '":', err.message);
        }
      });
  }

  // ── Auto-mount all [data-aa-menu] elements on the page ───────────────────
  function init() {
    var hosts = document.querySelectorAll('[data-aa-menu]');
    for (var i = 0; i < hosts.length; i++) {
      mount(hosts[i]);
    }
  }

  // Run after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
