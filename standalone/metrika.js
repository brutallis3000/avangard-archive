/* Standalone Grimoire audience only; no replay, forms, account data, or game events. */
(() => {
  const { origin, hostname, protocol, pathname, search, hash } = location;
  if (protocol !== 'https:' || hostname !== 'grimoireofmardita.com') return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
  if (hash || [...new URLSearchParams(search).keys()].some(key => ![
    'section', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'
  ].includes(key))) return;
  const path = pathname.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
  const titles = { '/': 'Гримуар Мардиты', '/grimoire/': 'Гримуар Мардиты — игра', '/pve/': 'Гримуар Мардиты — Хроники' };
  if (!Object.hasOwn(titles, path) || window.__marditaMetrika) return;
  if (path === '/' && new URLSearchParams(search).has('section')) return;
  window.__marditaMetrika = true;

  let referrer = '';
  try {
    const source = new URL(document.referrer);
    if (source.protocol === 'https:' || source.protocol === 'http:') referrer = source.origin;
  } catch { /* No referrer. */ }

  const id = 115182020;
  if (!window.ym) {
    window.ym = function () { (window.ym.a ||= []).push(arguments); };
    window.ym.l = Date.now();
  }
  window.ym(id, 'init', {
    defer: true, webvisor: false, clickmap: false, trackLinks: false,
    accurateTrackBounce: false, ecommerce: false, trackHash: false,
    sendTitle: false, disableYtm: true,
  });
  window.ym(id, 'hit', origin + path, { title: titles[path], referer: referrer });

  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + id;
  document.head.append(script);
})();
