/* Skip Vercel Web Analytics (and Google Tag Manager, see the head of each page) on devices that opt out.
   Open any page with ?notrack=1 to switch counting off on this device, ?notrack=0 to switch it back on.
   Or tap the "An Angasisye Innovation" line 5 times to toggle it (works inside the home-screen app too). */
(function () {
  var K = 'mm-notrack', msg = null;
  function get() { try { return localStorage.getItem(K) === '1'; } catch (e) { return false; } }
  function set(on) { try { on ? localStorage.setItem(K, '1') : localStorage.removeItem(K); return true; } catch (e) { return false; } }
  var m = /[?&]notrack=([01])(?:&|$)/.exec(location.search);
  if (m) { set(m[1] === '1'); msg = m[1] === '1' ? 'on' : 'off'; }

  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  // Drop every event while the flag is set, even ones queued before a toggle.
  window.va('beforeSend', function (ev) { return get() ? null : ev; });
  if (!get()) {
    var s = document.createElement('script');
    s.defer = true; s.src = '/_vercel/insights/script.js';
    document.head.appendChild(s);
  }

  var TXT = { on: 'Analytics off on this device. Your visits won\u2019t be counted.', off: 'Analytics back on for this device.' };
  function toast(t) {
    var d = document.createElement('div');
    d.setAttribute('role', 'status');
    d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9999;max-width:92vw;padding:12px 18px;background:#101a33;color:#fff;border:3px solid #ffd23f;border-radius:14px;font:700 15px/1.35 Inter,system-ui,sans-serif;box-shadow:0 6px 0 #000;text-align:center';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4500);
  }
  function ready() {
    if (msg) {
      toast(TXT[msg]);
      try { var u = new URL(location.href); u.searchParams.delete('notrack'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
    }
    var el = document.querySelector('.credit, .mm-credit'), n = 0, tm;
    if (!el) return;
    el.style.cursor = 'default';
    el.addEventListener('click', function () {
      n++; clearTimeout(tm); tm = setTimeout(function () { n = 0; }, 2500);
      if (n >= 5) { n = 0; var on = !get(); if (set(on)) toast(on ? TXT.on : TXT.off); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
