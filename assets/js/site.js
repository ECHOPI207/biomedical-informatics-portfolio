/* Site interactions: nav/CV dropdowns, cursor glow, chart lightbox, index filters. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobile burger: toggle menu, ☰/×, Esc + outside click close */
  const burger = document.getElementById('burger'), navlinks = document.getElementById('navlinks');
  if (burger && navlinks) {
    const setMenu = open => {
      navlinks.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      burger.textContent = open ? '×' : '☰';
    };
    burger.addEventListener('click', e => { e.stopPropagation(); setMenu(!navlinks.classList.contains('open')); });
    navlinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', e => {
      if (navlinks.classList.contains('open') && !e.target.closest('nav')) setMenu(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navlinks.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    matchMedia('(min-width: 1081px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  /* Dropdowns (Tracks + CV in nav, CV in hero share behaviour):
     aria-expanded, Esc to close/refocus, outside click to close,
     opening one closes the others. */
  document.querySelectorAll('.cvdrop, .navdrop').forEach(drop => {
    const btn = drop.querySelector('.cvdrop-btn, .navdrop-btn'), menu = drop.querySelector('.cvmenu, .navmenu');
    if (!btn || !menu) return;
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = menu.hidden;
      document.querySelectorAll('.cvmenu, .navmenu').forEach(m => { m.hidden = true; });
      document.querySelectorAll('.cvdrop-btn, .navdrop-btn').forEach(b => b.setAttribute('aria-expanded', 'false'));
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) { const first = menu.querySelector('a'); if (first) first.focus(); }
    });
    drop.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); close(); btn.focus(); }
      if (e.key === 'ArrowDown' && document.activeElement === btn) { e.preventDefault(); btn.click(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !menu.hidden && menu.contains(document.activeElement)) {
        e.preventDefault();
        const items = [...menu.querySelectorAll('a')];
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
      if (e.key === 'Home' && !menu.hidden && menu.contains(document.activeElement)) { e.preventDefault(); menu.querySelector('a').focus(); }
      if (e.key === 'End' && !menu.hidden && menu.contains(document.activeElement)) { e.preventDefault(); const items = menu.querySelectorAll('a'); items[items.length - 1].focus(); }
    });
    menu.addEventListener('click', close);
    document.addEventListener('click', e => { if (!drop.contains(e.target)) close(); });
  });

  /* Cursor radial glow on cards (disabled for reduced motion / touch) */
  if (!RM && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.card,.pathcard,.flag-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--x', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--y', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }

  /* Lightbox: click a chart/thumb image to enlarge */
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Enlarged chart');
  lb.innerHTML = '<button type="button" class="lb-close" aria-label="Close enlarged chart">×</button><figure><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(lb);
  const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lbClose = lb.querySelector('.lb-close');
  let lastFocus = null;
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
  lbClose.addEventListener('click', closeLb);
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
  const openLb = (src, alt, trigger) => {
    lastFocus = trigger; lbImg.src = src; lbImg.alt = alt || '';
    lbCap.textContent = alt || ''; lb.hidden = false;
    document.body.style.overflow = 'hidden'; lbClose.focus();
  };
  document.querySelectorAll('.thumb img,.frame img').forEach(img => {
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge chart: ' + (img.alt || 'project chart'));
    const open = e => { e.preventDefault(); e.stopPropagation(); openLb(img.currentSrc || img.src, img.alt || '', img); };
    img.addEventListener('click', open);
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(e); });
  });
  /* Project-index Chart buttons open the same lightbox */
  document.querySelectorAll('.chart-btn').forEach(btn => {
    btn.addEventListener('click', () => openLb(btn.dataset.chart, btn.dataset.chartTitle || 'Project chart', btn));
  });

  /* Project index track filters */
  const idx = document.getElementById('idx-filters');
  if (idx) {
    idx.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      idx.querySelectorAll('button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
      const t = b.dataset.track;
      document.querySelectorAll('.idx-table tbody tr').forEach(r => {
        r.style.display = (t === 'all' || r.dataset.track === t) ? '' : 'none';
      });
    }));
  }

  /* Keep #project-XX proof anchors working into the collapsed card grid */
  const openForHash = () => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    const det = el && el.closest('details');
    if (det && !det.open) {
      det.open = true;
      det.querySelectorAll('.reveal').forEach(c => c.classList.add('in'));
      el.scrollIntoView();
    }
  };
  addEventListener('hashchange', openForHash);
  openForHash();
  document.querySelectorAll('details.allcards').forEach(det =>
    det.addEventListener('toggle', () => {
      if (det.open) det.querySelectorAll('.reveal').forEach(c => c.classList.add('in'));
    }));
  /* Copy Email buttons (contact sections): clipboard API + fallback */
  document.querySelectorAll('.copy-email').forEach(btn => {
    const status = btn.parentElement.querySelector('.copy-status');
    const original = btn.textContent;
    let timer = null;
    const feedback = ok => {
      btn.textContent = ok ? 'Copied ✓' : 'Copy failed';
      if (status) status.textContent = ok ? 'Email address copied: ' + btn.dataset.email
                                           : 'Copy failed. Email address: ' + btn.dataset.email;
      clearTimeout(timer);
      timer = setTimeout(() => { btn.textContent = original; if (status) status.textContent = ''; }, 2200);
    };
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
        } else {
          const ta = document.createElement('textarea');
          ta.value = email; ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          const ok = document.execCommand('copy');
          ta.remove();
          if (!ok) throw new Error('copy command failed');
        }
        feedback(true);
      } catch (err) { feedback(false); }
    });
  });
})();
