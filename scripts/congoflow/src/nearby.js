// CongoFlow V1.5 — « Près de chez toi » : VRAIE carte interactive (§9).
// Fournisseur isolé dans map-provider.js (Google Maps ou MapLibre+MapTiler).
// Page épurée : AUCUN filtre — uniquement localisation, zoom (ordinateur),
// « Voir la liste » et un titre discret. Marqueurs = piles d'affiches avec
// titre + « Voir X de plus » + flamme pour les très hypés ; regroupement au
// dézoom ; zone visible + ~200 marqueurs + cache + délai 300 ms.
// Panneau : à gauche (ordinateur, 400 px, hauteur complète) / tiroir bas
// 3 positions (mobile : aperçu, moitié, plein écran). SANS CLÉ : message
// « Clé de carte manquante » — jamais de fausse carte ; la liste reste là.
import { t, tx, state, save, hypeScore, bumpStat, fmtDate, fmtTime, fmtPrice, IMG, icon, CITIES, userById, avatarHTML } from './core.js';

export function renderNearby(root, nav) {
  const s = state();
  let listMode = false;    // bascule carte / liste
  let mapApi = null;       // api du module carto (flyTo, refresh…)

  const myCity = CITIES.find(c => c.name === (s.user?.city || 'Kinshasa')) || CITIES[0];
  let me = { lat: myCity.lat, lng: myCity.lng, geo: false };

  root.innerHTML = `
  <div class="nb2-page">
    <div class="nb2-top">
      <p class="nb2-title t-label">${t('map.title')}</p>
      <div class="nb2-geo-note hidden" id="nb2GeoNote" role="status"></div>
    </div>

    <div class="nb2-stage">
      <div class="nb2-map" id="nb2Map" role="application" aria-label="${t('map.title')}"></div>
      <div class="map-panel hidden" id="mapPanel" role="dialog" aria-modal="true"></div>
    </div>

    <div class="nb2-bar">
      <button class="nb2-btn round" id="nb2Recentre" aria-label="${t('map.recenter')}">${icon('arrowUp', 16)}</button>
      <button class="nb2-btn main" id="nb2Toggle">${icon('dots', 14)} ${t('map.showList')}</button>
      <button class="nb2-btn round dark" id="nb2Geo" aria-label="${t('map.locate')}">${icon('pin', 15)}</button>
    </div>
  </div>`;

  const $ = q => root.querySelector(q);

  function dist(lat, lng) {
    const R = 6371, dLat = (lat - me.lat) * Math.PI / 180, dLng = (lng - me.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(me.lat * Math.PI / 180) * Math.cos(lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // événements à venir avec position
  function items() {
    return s.events.filter(e => e.status === 'ok' && e.lat != null && e.lng != null && new Date(e.date) > Date.now())
      .sort((a, b) => hypeScore(b) - hypeScore(a));
  }

  // ————— VRAIE carte via le module isolé —————
  function renderMap() {
    const host = $('#nb2Map');
    if (!host) return;
    // état hors connexion
    if (!navigator.onLine) {
      host.innerHTML = `<div class="map-missing card" role="alert"><h3 class="t-h3">${t('states.offlineTitle')}</h3><p class="t-body">${t('states.offlineText')}</p></div>`;
      return;
    }
    if (!window.__CF_MAP) return;
    host.classList.add('skel');   // skeleton pendant le chargement du fond
    window.__CF_MAP.init({
      container: host,
      events: items(),
      user: me,
      hype: e => hypeScore(e),
      img: e => (e.img && e.img.startsWith('data:')) ? e.img : IMG('w-poster-' + e.img),
      title: e => tx(e.title),
      moreTxt: n => t('map.more', { n }),
      iconFlame: icon('flame', 13),
      onEventClick: ev => openPanel([ev]),
      onClusterClick: g => openPanel(g.evs),
      onList: () => toggleList(true),
    }).then(api => {
      host.classList.remove('skel');
      mapApi = api && api.ok ? api : null;
      if (api.ok && api.map && api.map.addListener) {
        api.map.addListener('click', () => closePanel());   // clic sur la carte : ferme le panneau
      }
    });
  }

  // ————— panneau événement : ordinateur à gauche / mobile tiroir 3 positions —————
  const panel = () => root.querySelector('#mapPanel');

  function openPanel(evs) {
    const ev = evs[0];
    const u = userById(ev.organizer);
    const liked = (s.myLikes || []).includes(ev.id);
    const d = dist(ev.lat, ev.lng);
    const p = panel();
    if (!p) return;
    const isDesk = matchMedia('(min-width: 860px)').matches;
    p.classList.remove('hidden', 'desk', 'mob');
    p.classList.add(isDesk ? 'desk' : 'mob');
    p.dataset.snap = isDesk ? 'open' : 'peek';
    p.innerHTML = `
      <div class="mp-grip" id="mpGrip" aria-hidden="true"><span></span></div>
      <button class="mp-close icon-btn" id="mpClose" aria-label="${t('common.close')}">${icon('close', 16)}</button>
      <div class="mp-scroll">
        <div class="mp-hero">
          <img src="${(ev.img && ev.img.startsWith('data:')) ? ev.img : IMG('w-poster-' + ev.img)}" alt="${tx(ev.title)}">
          <div class="mp-head">
            <span class="badge-hype">${icon('flame', 12)} ${hypeScore(ev).toLocaleString()}</span>
            <span class="ev-price ${ev.price?.on ? '' : 'free'}">${ev.price?.on ? fmtPrice(ev.price) : t('common.free')}</span>
          </div>
        </div>
        <div class="mp-body">
          <h3 class="t-h3">${tx(ev.title)}</h3>
          <p class="mp-meta t-small">${icon('calendar', 12)} ${fmtDate(ev.date)} · ${fmtTime(ev.date)} · ${t('feed.categories')[ev.category] || ev.category}</p>
          <p class="mp-meta t-small">${icon('pin', 12)} ${ev.area || ev.commune}, ${ev.city}${ev.landmark ? ' · ' + tx(ev.landmark) : ''} · ${t('map.km', { n: d < 1 ? d.toFixed(1) : Math.round(d) })}</p>
          ${u ? `<p class="mp-meta t-small">${avatarHTML(u, 'xav')} ${u.name}</p>` : ''}
          ${ev.sub ? `<p class="mp-desc t-body">${tx(ev.sub)}</p>` : ''}
        </div>
        ${evs.length > 1 ? `<div class="mp-others t-label">${t('map.othersHere', { n: evs.length - 1 })}</div>
        <div class="mp-list">${evs.slice(1).map(e => `
          <button class="mp-row" data-ev="${e.id}">
            <img src="${(e.img && e.img.startsWith('data:')) ? e.img : IMG('w-poster-' + e.img)}" alt="">
            <div><strong>${tx(e.title)}</strong><span class="t-small">${fmtDate(e.date)} · ${e.price?.on ? fmtPrice(e.price) : t('common.free')}</span></div>
          </button>`).join('')}</div>` : ''}
        <div class="mp-actions">
          <a class="btn btn-sm btn-ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${ev.lat},${ev.lng}">${t('map.route')}</a>
          <button class="btn btn-sm ${liked ? 'btn-dark' : 'btn-ghost'}" id="mpLike">${liked ? t('detail.likedEvent') : t('detail.likeEvent')}</button>
          <button class="btn btn-sm btn-ghost" id="mpShare">${t('common.share')}</button>
          <button class="btn btn-sm btn-primary" id="mpMore">${t('map.view')}</button>
        </div>
      </div>`;

    p.querySelector('#mpClose').addEventListener('click', closePanel);
    p.querySelectorAll('[data-ev]').forEach(b => b.addEventListener('click', () => { location.hash = '#/ev/' + b.dataset.ev; }));
    p.querySelector('#mpMore').addEventListener('click', () => { location.hash = '#/ev/' + ev.id; });
    p.querySelector('#mpLike').addEventListener('click', function () {
      s.myLikes = s.myLikes || [];
      const i = s.myLikes.indexOf(ev.id);
      if (i === -1) { s.myLikes.push(ev.id); bumpStat(ev.id, 'likes'); this.textContent = t('detail.likedEvent'); this.classList.replace('btn-ghost', 'btn-dark'); }
      else { s.myLikes.splice(i, 1); this.textContent = t('detail.likeEvent'); this.classList.replace('btn-dark', 'btn-ghost'); }
      save();
    });
    p.querySelector('#mpShare').addEventListener('click', async () => {
      const url = location.origin + location.pathname + '#/ev/' + ev.id;
      if (navigator.share) { try { await navigator.share({ title: tx(ev.title), text: t('detail.shareText'), url }); } catch (e) {} }
      else { try { await navigator.clipboard.writeText(url); } catch (e) {} }
    });
    bindDrawer(p);
  }

  // tiroir mobile : 3 positions (aperçu / moitié / plein écran) au glissement
  function bindDrawer(p) {
    const grip = p.querySelector('#mpGrip');
    if (!grip) return;
    const snaps = ['peek', 'half', 'full'];
    let y0 = null;
    grip.addEventListener('pointerdown', e => { y0 = e.clientY; grip.setPointerCapture(e.pointerId); });
    grip.addEventListener('pointermove', e => {
      if (y0 == null) return;
      p.dataset.snap = 'drag';
      p.style.setProperty('--dragY', Math.max(0, e.clientY - y0) + 'px');
    });
    grip.addEventListener('pointerup', e => {
      if (y0 == null) return;
      const dy = e.clientY - y0;
      p.style.removeProperty('--dragY');
      const cur = Math.max(0, snaps.indexOf(p.dataset.snap === 'drag' ? 'half' : p.dataset.snap));
      let next = cur;
      if (dy < -60) next = Math.min(2, cur + 1);
      else if (dy > 60) next = Math.max(0, cur - 1);
      y0 = null;
      p.dataset.snap = snaps[next];
    });
    grip.addEventListener('dblclick', () => { p.dataset.snap = p.dataset.snap === 'full' ? 'peek' : 'full'; });
  }

  function closePanel() {
    const p = panel();
    if (p) p.classList.add('hidden');
  }

  // ————— liste (bascule) —————
  function renderList() {
    const list = items();
    root.querySelector('.nb2-stage').innerHTML = `
    <div class="nb2-listmode">
      ${list.length ? list.map(e => {
        const u = userById(e.organizer);
        const d = dist(e.lat, e.lng);
        return `
      <button class="nb2-li" data-open="${e.id}">
        <img src="${(e.img && e.img.startsWith('data:')) ? e.img : IMG('w-poster-' + e.img)}" alt="${tx(e.title)}" loading="lazy">
        <div class="nb2-li-body">
          <strong>${tx(e.title)}</strong>
          <span class="t-small">${icon('calendar', 11)} ${fmtDate(e.date)} · ${fmtTime(e.date)} · ${icon('flame', 11)} ${hypeScore(e).toLocaleString()}</span>
          <span class="t-small">${icon('pin', 11)} ${e.area}, ${e.city} · ${t('map.km', { n: d < 1 ? d.toFixed(1) : Math.round(d) })}</span>
          <span class="nb2-li-foot"><em class="ev-price ${e.price?.on ? '' : 'free'}">${e.price?.on ? fmtPrice(e.price) : t('common.free')}</em>${u ? `<i class="nb2-li-org">${avatarHTML(u, 'xav')}</i>` : ''}</span>
        </div>
      </button>`;
      }).join('') : `
      <div class="state-box card"><div class="state-illu">${icon('pin', 26)}</div>
      <p class="t-body">${t('search.noResults')}</p></div>`}
    </div>`;
    root.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { location.hash = '#/ev/' + b.dataset.open; }));
  }

  function toggleList(force) {
    listMode = force != null ? force : !listMode;
    const btn = $('#nb2Toggle');
    if (btn) btn.innerHTML = listMode ? `${icon('pin', 14)} ${t('map.map')}` : `${icon('dots', 14)} ${t('map.showList')}`;
    if (listMode) renderList();
    else {
      root.querySelector('.nb2-stage').innerHTML = `
      <div class="nb2-map" id="nb2Map" role="application" aria-label="${t('map.title')}"></div>
      <div class="map-panel hidden" id="mapPanel" role="dialog"></div>`;
      renderMap();
    }
  }

  // ————— contrôles (verre §3.8) —————
  $('#nb2Recentre').addEventListener('click', () => { if (mapApi) mapApi.flyTo(me.lat, me.lng, 13); });
  $('#nb2Geo').addEventListener('click', () => {
    if (!navigator.geolocation) return geoFail();
    $('#nb2Geo').disabled = true;
    navigator.geolocation.getCurrentPosition(pos => {
      me = { lat: pos.coords.latitude, lng: pos.coords.longitude, geo: true };
      $('#nb2Geo').disabled = false;
      $('#nb2GeoNote').classList.add('hidden');
      if (mapApi) mapApi.flyTo(me.lat, me.lng, 13);
      else toggleList(false);
    }, () => geoFail(), { timeout: 6000 });
  });
  function geoFail() {
    $('#nb2Geo').disabled = false;
    me = { lat: myCity.lat, lng: myCity.lng, geo: false };
    const note = $('#nb2GeoNote');
    note.textContent = t('map.noGeo', { city: myCity.name });
    note.classList.remove('hidden');
  }
  $('#nb2Toggle').addEventListener('click', () => toggleList());

  // Échap ferme le panneau (ordinateur)
  const esc = e => {
    if (e.key === 'Escape') { const p = panel(); if (p && !p.classList.contains('hidden')) closePanel(); }
    if (!root.isConnected) removeEventListener('keydown', esc);
  };
  addEventListener('keydown', esc);

  renderMap();
}
