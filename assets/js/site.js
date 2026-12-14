/* Site interactions: nav/CV dropdowns, cursor glow, chart lightbox, index filters. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); }
      if (e.key === 'ArrowDown' && document.activeElement === btn) { e.preventDefault(); btn.click(); }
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
  document.querySelectorAll('.thumb img,.frame img').forEach(img => {
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge chart: ' + (img.alt || 'project chart'));
    const open = e => {
      e.preventDefault(); e.stopPropagation();
      lastFocus = img; lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt || '';
      lbCap.textContent = img.alt || ''; lb.hidden = false;
      document.body.style.overflow = 'hidden'; lbClose.focus();
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(e); });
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
})();
