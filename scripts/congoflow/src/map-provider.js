// CongoFlow V1.5 — module cartographique ISOLÉ (§9). Un seul point d'entrée :
//   __CF_MAP.init({ container, events, user, hype, img, title, moreTxt,
//                   iconFlame, onEventClick, onClusterClick, onList })
// Fournisseurs : Google Maps JavaScript API (clé AIza…) ou MapLibre + MapTiler.
// SANS CLÉ : état « Clé de carte manquante » — on ne dessine JAMAIS une fausse carte.
// Clé (jamais dans le dépôt) : variable d'environnement CF_MAP_KEY au build
// (placeholder __MAP_KEY__ dans window.__CF_MAP_KEY) OU ?mapkey=… mémorisé
// dans localStorage (utile pour tester un aperçu sans redéployer).
// Coûts (indicatifs) : Google Maps Dynamic ≈ 28 $/1 000 chargements de carte
// (crédit 200 $/mois) → 1 000 v ≈ 28 $, 10 000 ≈ 280 $, 100 000 ≈ 2 800 $.
// MapTiler : ~0 € jusqu'à ~100 000 tuiles/mois → 1 000/10 000/100 000
// affichages ≈ 0 € / 0-20 € / 50-100 € selon les tuiles chargées.
(function () {
  'use strict';

  var T = (window.__CF_T && window.__CF_T()) || function (k) { return k; };

  function mapKey() {
    try {
      var k = window.__CF_MAP_KEY;
      if (k && k !== '__MAP_KEY__' && k !== '') return k;
      var m = /[?&]mapkey=([^&]+)/.exec(location.search);
      if (m) {
        localStorage.setItem('cf_map_key', decodeURIComponent(m[1]));
        history.replaceState(null, '', location.pathname + location.hash);
      }
      return localStorage.getItem('cf_map_key') || '';
    } catch (e) { return ''; }
  }

  function missingKey(container, onList) {
    container.innerHTML =
      '<div class="map-missing card" role="alert">' +
        '<h3 class="t-h3">' + T('map.missingKeyTitle') + '</h3>' +
        '<p class="t-body">' + T('map.missingKeyText') + '</p>' +
        '<button class="btn btn-primary btn-sm" id="mmList">' + T('map.showList') + '</button>' +
      '</div>';
    var b = container.querySelector('#mmList');
    if (b) b.addEventListener('click', function () { if (onList) onList(); });
  }

  function loadError(container) {
    container.innerHTML =
      '<div class="map-missing card" role="alert">' +
        '<h3 class="t-h3">' + T('map.loadErrorTitle') + '</h3>' +
        '<p class="t-body">' + T('map.loadErrorText') + '</p>' +
      '</div>';
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res;
      s.onerror = function () { rej(new Error('load fail')); };
      document.head.appendChild(s);
    });
  }

  // ————— Google Maps : marqueurs-affiches (OverlayView), regroupement à l'écran,
  // zone visible + 200 max + cache, délai 300 ms après chaque déplacement —————
  function initGoogle(o) {
    var container = o.container, events = o.events || [], user = o.user;
    var map = new google.maps.Map(container, {
      center: { lat: user.lat, lng: user.lng },
      zoom: 12,
      disableDefaultUI: true,
      zoomControl: matchMedia('(min-width: 860px)').matches,   // zoom : ordinateur
      gestureHandling: 'greedy', clickableIcons: false,
    });
    // position : point + cercle de précision
    new google.maps.Marker({
      position: { lat: user.lat, lng: user.lng }, map: map, zIndex: 5,
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#1D6FE8', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2.5 },
    });
    new google.maps.Circle({
      center: { lat: user.lat, lng: user.lng }, radius: 350, map: map,
      fillColor: '#1D6FE8', fillOpacity: .08, strokeWeight: 0,
    });

    // projection (disponible dès le premier draw de l'OverlayView auxiliaire)
    var projHelper = new google.maps.OverlayView();
    projHelper.draw = function () { projHelper.proj = this.getProjection(); };
    projHelper.setMap(map);
    function px(lat, lng) {
      if (!projHelper.proj) return null;
      var p = projHelper.proj.fromLatLngToContainerPixel(new google.maps.LatLng(lat, lng));
      return { x: p.x, y: p.y };
    }

    var cache = new Map(), markers = [], debounce = null;

    function clusters() {
      var b = map.getBounds(), z = Math.round(map.getZoom());
      if (!b || !projHelper.proj) return [];
      var ck = z + ':' + [b.getSouthWest().lat().toFixed(2), b.getSouthWest().lng().toFixed(2),
                           b.getNorthEast().lat().toFixed(2), b.getNorthEast().lng().toFixed(2)].join(',');
      if (cache.has(ck)) return cache.get(ck);
      // événements de la zone visible uniquement, ~200 marqueurs max
      var vis = events.filter(function (e) { return e.lat != null && b.contains({ lat: e.lat, lng: e.lng }); }).slice(0, 200);
      var groups = [];
      vis.forEach(function (e) {
        var p = px(e.lat, e.lng); if (!p) return;
        for (var i = 0; i < groups.length; i++) {
          var q = px(groups[i].lat, groups[i].lng);
          if (Math.hypot(p.x - q.x, p.y - q.y) < 48) { groups[i].evs.push(e); return; }
        }
        groups.push({ lat: e.lat, lng: e.lng, evs: [e] });
      });
      if (cache.size > 12) cache.clear();
      cache.set(ck, groups);
      return groups;
    }

    function build() {
      markers.forEach(function (m) { m.setMap(null); });
      markers = [];
      clusters().forEach(function (g) { markers.push(new PosterMarker(g)); });
    }

    // ——— marqueur-affiche : pile de vignettes + titre + « Voir X de plus » + flamme ———
    var PosterMarker = function (group) {
      this.group = group;
      this.el = null;
      this.setMap(map);
    };
    PosterMarker.prototype = Object.create(google.maps.OverlayView.prototype);
    PosterMarker.prototype.onAdd = function () {
      var g = this.group, ev = g.evs[0], big = o.hype(ev) > 5000;
      var el = document.createElement('button');
      el.className = 'gmk' + (big ? ' big' : '');
      el.setAttribute('aria-label', o.title(ev));
      var evs = g.evs.slice(0, 3);
      el.innerHTML =
        '<span class="gmk-stack">' + evs.map(function (e, i) {
          return '<img src="' + o.img(e) + '" alt="" style="--r:' + ((i - 1) * 7) + 'deg;--d:' + (i * 3) + 'px">';
        }).join('') + '</span>' +
        (big ? '<span class="gmk-flame">' + o.iconFlame + '</span>' : '') +
        '<span class="gmk-title">' + o.title(ev) +
          (g.evs.length > 1 ? ' <em>· ' + o.moreTxt(g.evs.length - 1) + '</em>' : '') + '</span>';
      var self = this;
      el.addEventListener('click', function (e2) {
        e2.stopPropagation();
        document.querySelectorAll('.gmk.on').forEach(function (x) { x.classList.remove('on'); });
        el.classList.add('on');                       // le marqueur grossit (CSS)
        map.panTo({ lat: g.lat, lng: g.lng });
        if (g.evs.length > 1) { if (o.onClusterClick) o.onClusterClick(g); }
        else if (o.onEventClick) o.onEventClick(ev);
      });
      this.el = el;
      this.getPanes().floatPane.appendChild(el);
    };
    PosterMarker.prototype.draw = function () {
      if (!this.el) return;
      var p = this.getProjection().fromLatLngToDivPixel(new google.maps.LatLng(this.group.lat, this.group.lng));
      this.el.style.transform = 'translate(' + Math.round(p.x - 46) + 'px,' + Math.round(p.y - 62) + 'px)';
    };
    PosterMarker.prototype.onRemove = function () { if (this.el) { this.el.remove(); this.el = null; } };

    map.addListener('idle', function () { clearTimeout(debounce); debounce = setTimeout(build, 300); });
    map.addListener('zoom_changed', function () { clearTimeout(debounce); debounce = setTimeout(build, 300); });
    setTimeout(build, 250);   // premier build dès que la projection existe

    return {
      ok: true, provider: 'google', map: map,
      flyTo: function (lat, lng, z) { map.panTo({ lat: lat, lng: lng }); if (z) map.setZoom(z); },
      refresh: build,
      destroy: function () { markers.forEach(function (m) { m.setMap(null); }); },
    };
  }

  // ————— MapLibre + MapTiler (si l'utilisateur fournit une clé MapTiler) —————
  function initMapLibre(o) {
    var map = new maplibregl.Map({
      container: o.container,
      center: [o.user.lng, o.user.lat], zoom: 12,
      style: 'https://api.maptiler.com/maps/streets-v2/style.json?key=' + encodeURIComponent(o.key),
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    var dot = document.createElement('div'); dot.className = 'mlk-user';
    new maplibregl.Marker({ element: dot }).setLngLat([o.user.lng, o.user.lat]).addTo(map);
    (o.events || []).filter(function (e) { return e.lat != null; }).slice(0, 200).forEach(function (e) {
      var el = document.createElement('button');
      el.className = 'gmk';
      el.innerHTML = '<span class="gmk-stack"><img src="' + o.img(e) + '" alt=""></span>' +
        '<span class="gmk-title">' + o.title(e) + '</span>';
      el.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (o.onEventClick) o.onEventClick(e);
        map.flyTo({ center: [e.lng, e.lat], zoom: 14 });
      });
      new maplibregl.Marker({ element: el }).setLngLat([e.lng, e.lat]).addTo(map);
    });
    return { ok: true, provider: 'maplibre', map: map };
  }

  // ————— API publique —————
  window.__CF_MAP = {
    hasKey: function () { return !!mapKey(); },
    getKey: mapKey,
    init: function (o) {
      var key = mapKey(), container = o.container;
      if (!key) { missingKey(container, o.onList); return Promise.resolve({ ok: false, reason: 'no-key' }); }
      var isGoogle = /^AIza/.test(key);
      var already = isGoogle ? (window.google && window.google.maps) : window.maplibregl;
      var load = already ? Promise.resolve() : loadScript(isGoogle
        ? 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&v=weekly&language=fr'
        : 'https://unpkg.com/maplibre-gl@4/dist/maplibre-gl.js');
      return load.then(function () {
          if (isGoogle) return initGoogle({
            container: container, events: o.events || [], user: o.user,
            hype: o.hype, img: o.img, title: o.title, moreTxt: o.moreTxt, iconFlame: o.iconFlame,
            onEventClick: o.onEventClick, onClusterClick: o.onClusterClick,
          });
          return initMapLibre({
            key: key, container: container, events: o.events || [], user: o.user,
            img: o.img, title: o.title, onEventClick: o.onEventClick,
          });
        })
        .catch(function () { loadError(container); return { ok: false, reason: 'load-error' }; });
    },
  };
})();
