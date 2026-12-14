import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre finds its worker from its own module URL, which does not survive a
// production build. Build the worker here and give the URL to MapLibre.
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { MAP } from './data.js';

maplibregl.setWorkerUrl(mapWorkerUrl);

/* Map tiles and labels come from OpenFreeMap (free, no key).
   The colors follow the green and gray style from Snazzy Maps. */

let map = null;
let phoneMap = null;

const COLORS = {
  ground: '#f0fcf7',
  landuse: '#f5f5f5',
  park: '#e6f4e8',
  wood: '#dff0e3',
  water: '#e2f6fe',
  waterLine: '#cfe6ee',
  building: '#eef0ea',
  buildingLine: '#dfe3da',
  path: '#e7ece0',
  road: '#ffffff',
  roadEdge: '#e6e9e2',
  rail: '#d8dcd4',
  line: '#d9dbd1',
  label: '#5f6b60',
  waterLabel: '#7f9aa3',
};

function buildStyle() {
  const roads = (id, classes, width) => ({
    id,
    type: 'line',
    source: 'ofm',
    'source-layer': 'transportation',
    filter: ['in', ['get', 'class'], ['literal', classes]],
    paint: {
      'line-color': COLORS.road,
      'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1, 17, width],
    },
  });

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      ofm: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': COLORS.ground } },
      {
        id: 'landuse',
        type: 'fill',
        source: 'ofm',
        'source-layer': 'landuse',
        paint: { 'fill-color': COLORS.landuse },
      },
      {
        id: 'park',
        type: 'fill',
        source: 'ofm',
        'source-layer': 'park',
        paint: { 'fill-color': COLORS.park },
      },
      {
        id: 'wood',
        type: 'fill',
        source: 'ofm',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'wood'],
        paint: { 'fill-color': COLORS.wood },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'ofm',
        'source-layer': 'water',
        paint: { 'fill-color': COLORS.water },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'ofm',
        'source-layer': 'waterway',
        paint: {
          'line-color': COLORS.waterLine,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1, 17, 7],
        },
      },
      {
        id: 'building',
        type: 'fill',
        source: 'ofm',
        'source-layer': 'building',
        paint: { 'fill-color': COLORS.building, 'fill-outline-color': COLORS.buildingLine },
      },
      {
        id: 'path',
        type: 'line',
        source: 'ofm',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['path', 'track', 'pedestrian', 'steps']]],
        paint: {
          'line-color': COLORS.path,
          'line-width': ['interpolate', ['linear'], ['zoom'], 15, 1.5, 18, 6],
        },
      },
      roads('road-minor', ['minor', 'service', 'busway'], 4),
      roads('road-med', ['secondary', 'tertiary'], 6),
      {
        id: 'road-major',
        type: 'line',
        source: 'ofm',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
        paint: {
          'line-color': COLORS.road,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 2, 17, 12],
          'line-gap-width': 0.5,
        },
      },
      {
        id: 'road-edge',
        type: 'line',
        source: 'ofm',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
        paint: {
          'line-color': COLORS.roadEdge,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 3, 17, 14],
        },
      },
      {
        id: 'rail',
        type: 'line',
        source: 'ofm',
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'rail'],
        paint: { 'line-color': COLORS.rail, 'line-width': 2, 'line-dasharray': [2, 2] },
      },
      {
        id: 'boundary',
        type: 'line',
        source: 'ofm',
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 8],
        paint: { 'line-color': COLORS.line, 'line-width': 1, 'line-dasharray': [3, 3] },
      },
      {
        id: 'water-label',
        type: 'symbol',
        source: 'ofm',
        'source-layer': 'water_name',
        minzoom: 14,
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Italic'],
          'text-size': 12,
          'symbol-placement': 'line',
        },
        paint: { 'text-color': COLORS.waterLabel, 'text-halo-color': '#ffffff', 'text-halo-width': 1.4 },
      },
      {
        id: 'road-label',
        type: 'symbol',
        source: 'ofm',
        'source-layer': 'transportation_name',
        minzoom: 15,
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'symbol-placement': 'line',
          'text-padding': 2,
        },
        paint: { 'text-color': COLORS.label, 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
      },
      {
        id: 'place-label',
        type: 'symbol',
        source: 'ofm',
        'source-layer': 'place',
        minzoom: 13,
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'neighbourhood', 'quarter', 'town', 'city']]],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 17, 14],
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.12,
        },
        paint: { 'text-color': '#7b847a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
      },
    ],
  };
}

function addLine(map, id, color, width) {
  if (!map.getSource(id)) {
    map.addSource(id, {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: MAP.path },
      },
    });
  }
  if (!map.getLayer(id)) {
    map.addLayer({
      id,
      type: 'line',
      source: id,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': width, 'line-opacity': 0.95 },
    });
  }
}

function stopPin(stop, current = false) {
  const el = document.createElement('div');
  el.className = `stop-pin${current ? ' is-here' : ''}`;
  el.innerHTML = `<span class="stop-pin-num">${stop.n}</span>`;
  return el;
}

function popup(text) {
  const el = document.createElement('div');
  el.className = 'map-pop';
  el.textContent = text;
  return el;
}

export function mountRouteMap(container) {
  if (!container) return null;
  try {
    map = new maplibregl.Map({
      container,
      style: buildStyle(),
      center: MAP.center,
      zoom: MAP.zoom,
      attributionControl: { compact: true },
    });
  } catch (error) {
    console.warn('map:', error.message);
    container.classList.add('map-off');
    return null;
  }
  map.scrollZoom.disable();

  map.on('load', () => {
    addLine(map, 'walk', '#2b664b', 7);

    MAP.stops.forEach((stop) => {
      new maplibregl.Marker({ element: stopPin(stop), anchor: 'center' })
        .setLngLat(stop.lngLat)
        .setPopup(new maplibregl.Popup({ offset: 22, closeButton: false, className: 'map-popup' }).setDOMContent(popup(stop.name)))
        .addTo(map);
    });

    const bounds = new maplibregl.LngLatBounds();
    MAP.path.forEach((point) => bounds.extend(point));
    map.fitBounds(bounds, { padding: { top: 74, bottom: 96, left: 140, right: 96 }, duration: 0 });
  });

  map.on('error', (event) => {
    if (event?.error?.message) console.warn('map:', event.error.message);
  });

  return map;
}

/* The same map, small, on the phone screen. It shows the route and the current stop. */
export function mountPhoneMap(container, stopIndex = 0) {
  if (!container) return null;
  try {
    phoneMap = new maplibregl.Map({
      container,
      style: buildStyle(),
      center: MAP.center,
      zoom: MAP.zoom,
      interactive: false,
      attributionControl: { compact: true },
    });
  } catch (error) {
    console.warn('map:', error.message);
    container.classList.add('map-off');
    return null;
  }

  phoneMap.on('load', () => {
    addLine(phoneMap, 'walk', '#2b664b', 5);

    MAP.stops.forEach((stop, index) => {
      new maplibregl.Marker({ element: stopPin(stop, index === stopIndex), anchor: 'center' })
        .setLngLat(stop.lngLat)
        .addTo(phoneMap);
    });

    const bounds = new maplibregl.LngLatBounds();
    MAP.path.forEach((point) => bounds.extend(point));
    phoneMap.fitBounds(bounds, { padding: 44, duration: 0 });
  });

  phoneMap.on('error', (event) => {
    if (event?.error?.message) console.warn('map:', event.error.message);
  });

  return phoneMap;
}

export function disposeRouteMap() {
  if (map) map.remove();
  if (phoneMap) phoneMap.remove();
  map = null;
  phoneMap = null;
}
