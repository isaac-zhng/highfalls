import {
  INTERESTS,
  ROUTE_STOPS,
  PHONE_STOPS,
  ROUTE_NAME,
  ROUTE_STATS,
  PHOTO,
  OVERLOOK_VIDEO,
  STOP_VIEWS,
  PAN_SECS,
} from './data.js';
import { ICONS } from './icons.js';
import { qrSvg } from './qr.js';
import { mountRouteMap, mountPhoneMap, disposeRouteMap } from './map.js';
import './styles.css';

const app = document.getElementById('app');
const IDLE_MS = 120000;

const state = {
  screen: 'welcome', // welcome | interests | route | stage
  selected: new Set(['history']),
  stop: 0,
  expanded: false,
  descOpen: false, // the visitor's own choice for the description, kept across stops
  phone: 'stop', // stop | camera | prompt | scrapbook
  dir: 'forward',
  scanning: false,
  started: false,
  videoTime: 0, // where the overlook film is when the camera opens
  panP: 0, // how far the Brown's Race camera has panned, 0 to 1
  panDir: 1, // 1 pans right, -1 pans back left
  shot: null, // the frame the visitor took, kept when they add it
  photos: [null, null, null], // the photo each stop adds to the scrapbook
};

/* The chip camera shows the filmed view only at the last stop, the overlook. */
function atOverlook() {
  return state.stop === PHONE_STOPS.length - 1;
}

/* The first two stops have a still photo the camera pans across. */
function stopView() {
  return STOP_VIEWS[state.stop] || null;
}

/* ------------------------------------------------------------------ icons */

/* ---------------------------------------------------------------- helpers */

function logo(light = false) {
  return `<div class="logo${light ? ' logo-light' : ''}">
    <span class="logo-name">High Falls</span>
    <span class="logo-sub">Visitor Center</span>
  </div>`;
}

function kioskTop() {
  return `<header class="top">
    <button class="back" data-act="back">${ICONS.backArrow}<span>Back</span></button>
    ${logo()}
  </header>`;
}

/* ------------------------------------------------------------ kiosk pages */

function welcomePage() {
  return `<div class="kiosk-page welcome-page">
    <img class="trees" src="/assets/welcome-trees.svg" alt="" aria-hidden="true" />
    <div class="welcome-content">
      <h1 class="welcome-title">
        <span class="line1">Ready to Explore</span>
        <span class="line2">the</span>
        <span class="line3">High Falls?</span>
      </h1>
      <button class="pill get-started" data-act="start">Get Started ${ICONS.arrowWide}</button>
    </div>
  </div>`;
}

function interestCard(item) {
  const on = state.selected.has(item.id);
  return `<button class="interest" data-act="interest" data-id="${item.id}" aria-pressed="${on}">
    <span class="interest-head">
      <span class="interest-icon">${ICONS[item.icon]}</span>
      <span class="interest-title">${item.title}</span>
    </span>
    <span class="interest-desc">${item.desc}</span>
    <span class="interest-mark">${on ? ICONS.check : ICONS.plus}</span>
  </button>`;
}

function interestsPage() {
  return `<div class="kiosk-page">
    ${kioskTop()}
    <div class="interests">
      <div class="interests-left">
        <h2 class="page-title">What do you want to do?</h2>
        <div class="interest-grid">${INTERESTS.map(interestCard).join('')}</div>
      </div>
      <aside class="summary">
        <img class="summary-photo" src="${PHOTO}" alt="High Falls and the old mill ruins" />
        <div class="summary-stats">
          <div class="stat">
            <span class="stat-num">${ROUTE_STATS.stops}</span>
            <span class="stat-label">Trail<br />stops</span>
          </div>
          <span class="stat-rule"></span>
          <div class="stat">
            <span class="stat-num">${ROUTE_STATS.mins}</span>
            <span class="stat-label">Mins</span>
          </div>
        </div>
        <button class="pill build" data-act="build">Build My Route</button>
      </aside>
    </div>
  </div>`;
}

function routePage() {
  const rows = ROUTE_STOPS.map(
    (stop) => `<li class="route-row"><span class="route-num">${stop.n}</span><span class="route-name">${stop.name}</span></li>`
  ).join('');

  return `<div class="kiosk-page">
    ${kioskTop()}
    <div class="route-layout">
      <section class="route-card">
        <h2 class="route-title">${ROUTE_NAME}</h2>
        <div class="route-body">
          <div class="route-map">
            <div class="route-map-canvas" data-map="route"></div>
          </div>
          <ol class="route-list">${rows}</ol>
        </div>
      </section>
      <button class="qr-card" data-act="scan" aria-label="Scan the QR code">
        <h2 class="qr-title">Scan the QR code</h2>
        <span class="qr-box">${qrSvg()}</span>
      </button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------ phone pages */

function phoneHeader(action) {
  return `<header class="ph-header">
    <button class="ph-back" data-act="${action}" aria-label="Back">${ICONS.chevronLeft}</button>
    <div class="ph-logo"><b>High Falls</b><span>Visitor Center</span></div>
  </header>`;
}

function stopPage() {
  const stop = PHONE_STOPS[state.stop];
  const next = PHONE_STOPS[state.stop + 1];
  const isLast = !next && state.stop > 0;
  const expanded = state.expanded && Boolean(stop.desc);
  // Stop 01 shows the "Start directions" button until the route starts, then it is step 1 of the route.
  const first = state.stop === 0 && !state.started;

  const desc = stop.desc
    ? `<div class="desc"><div class="desc-inner"><p>${stop.desc}</p></div></div>`
    : '';

  let foot;
  if (first) {
    foot = `<div class="sheet-foot">
      <button class="cta" data-act="start-route">Start directions ${ICONS.send}</button>
    </div>`;
  } else if (isLast) {
    foot = `<div class="sheet-foot">
      <div class="rule"></div>
      <p class="foot-label">Last stop</p>
      <p class="foot-note">You’ve reached the end of your route</p>
      <button class="cta cta-blue" data-act="scrapbook">See your scrapbook ${ICONS.arrowRight}</button>
    </div>`;
  } else {
    foot = `<div class="sheet-foot">
      <div class="rule"></div>
      <p class="foot-label">Up next</p>
      <p class="foot-name">${next.name}</p>
      <button class="cta" data-act="next-stop">Continue to next stop ${ICONS.arrowRight}</button>
    </div>`;
  }

  return `<div class="phone-page" data-stop="${state.stop}" data-started="${state.started}" data-expanded="${expanded}" data-dir="${state.dir}">
    ${phoneHeader('phone-back')}
    <div class="ph-media">
      <div class="ph-map" data-map="phone"></div>
      ${
        state.started
          ? `<button class="fab fab-camera" data-act="camera" aria-label="Take a photo">${ICONS.cameraFab}</button>`
          : ''
      }
      <button class="fab fab-book" data-act="scrapbook" aria-label="My scrapbook">${ICONS.book}</button>
    </div>
    <div class="ph-sheet">
      <div class="route-handle" aria-hidden="true">
        <span class="handle-bar"></span>
      </div>
      ${first ? '' : '<p class="eyebrow">You’re currently at</p>'}
      <div class="stop-head">
        <span class="stop-num">${stop.n}</span>
        <h2 class="stop-name">${stop.name}</h2>
        ${
          stop.desc
            ? `<button class="chev" data-act="toggle-desc" aria-expanded="${expanded}" aria-label="Show details">${ICONS.chevronUp}</button>`
            : ''
        }
      </div>
      ${desc}
      ${foot}
    </div>
  </div>`;
}

function cameraPage() {
  const prompt = state.phone === 'prompt';
  const live = atOverlook();
  const view = stopView();
  // After the shutter the film stops and the screen holds the frame they took.
  const still = prompt ? state.shot : null;
  return `<div class="phone-page camera-page" data-dir="${state.dir}">
    <div class="cam">
      ${still ? `<img class="cam-still" src="${still}" alt="" aria-hidden="true" />` : ''}
      ${
        !still && live
          ? `<video class="cam-video" src="${OVERLOOK_VIDEO}" autoplay muted loop playsinline aria-hidden="true"></video>`
          : ''
      }
      ${
        !still && view
          ? `<div class="cam-pan"><img class="cam-pan-img" src="${view}" alt="" aria-hidden="true" /></div>`
          : ''
      }
      <button class="cam-back" data-act="camera-back" aria-label="Back">${ICONS.chevronLeft}</button>
      <div class="cam-logo"><b>High Falls</b><span>Visitor Center</span></div>
      <div class="brackets" aria-hidden="true">
        <span class="br br-tl"></span>
        <span class="br br-tr"></span>
        <span class="br br-bl"></span>
        <span class="br br-br"></span>
      </div>
      <button class="shutter" data-act="shutter" aria-label="Take a photo"></button>
      ${
        prompt
          ? `<div class="modal">
              <h2>Add to your scrapbook?</h2>
              <button class="modal-primary" data-act="save">Add to scrapbook</button>
              <button class="modal-link" data-act="notnow">Not now</button>
            </div>`
          : ''
      }
    </div>
  </div>`;
}

/* The scrapbook starts empty. A photo shows up only after the visitor takes one. */
function scrapbookPage() {
  const shots = [
    state.photos[0] && `<figure class="polaroid pol-1"><img src="${state.photos[0]}" alt="Brown’s Race" /></figure>`,
    state.photos[1] && `<figure class="polaroid pol-2"><img src="${state.photos[1]}" alt="Pont de Rennes" /></figure>`,
    state.photos[2] && `<figure class="round-photo"><img src="${state.photos[2]}" alt="High Falls Overlook" /></figure>`,
  ]
    .filter(Boolean)
    .join('');

  return `<div class="phone-page scrapbook-page" data-dir="${state.dir}">
    ${phoneHeader('scrapbook-back')}
    <div class="scrap">
      <h2 class="scrap-title">My Scrapbook</h2>
      ${shots}
    </div>
  </div>`;
}

function phoneScreen() {
  if (state.phone === 'camera' || state.phone === 'prompt') return cameraPage();
  if (state.phone === 'scrapbook') return scrapbookPage();
  return stopPage();
}

function stagePage() {
  return `<div class="kiosk-page stage-page">
    <div class="device-wrap">
      <div class="device">
        <div class="device-screen">
          ${phoneScreen()}
          <div class="island" aria-hidden="true"></div>
        </div>
      </div>
    </div>
  </div>`;
}

/* -------------------------------------------------------------- lifecycle */

function page() {
  if (state.screen === 'stage') return stagePage();
  if (state.screen === 'interests') return interestsPage();
  if (state.screen === 'route') return routePage();
  return welcomePage();
}

function render() {
  disposeRouteMap();
  app.innerHTML = `<div class="screen"><div class="frame">${page()}</div></div>`;
  fit();
  mountRouteMap(document.querySelector('[data-map="route"]'));
  mountPhoneMap(document.querySelector('[data-map="phone"]'), state.stop);
  playCamera();
}

/* The view keeps moving where it was, also behind the save question. */
function playCamera() {
  const video = document.querySelector('.cam-video');
  if (video) {
    if (state.videoTime) video.currentTime = state.videoTime;
    const played = video.play();
    if (played && typeof played.catch === 'function') played.catch(() => {});
  }
  startPan();
}

/* ------------------------------------------ Brown's Race panning camera */

const pan = { raf: 0, p: 0, dir: 1, travel: 0, last: 0 };

function stopPan() {
  if (pan.raf) cancelAnimationFrame(pan.raf);
  pan.raf = 0;
  pan.last = 0;
}

/* The pan slows down at each end, like a hand turning a camera. */
function smooth(p) {
  return p * p * (3 - 2 * p);
}

function panBox() {
  return document.querySelector('.cam-pan');
}

function panOffset(box, img, p) {
  const w = box.clientWidth || 1;
  const h = box.clientHeight || 1;
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  return { scale, w, h, travel: Math.max(0, img.naturalWidth * scale - w), x: -smooth(p) };
}

/* One still photo, swept left to right and back, until the visitor takes a picture. */
function startPan() {
  stopPan();
  const box = panBox();
  const img = box ? box.querySelector('.cam-pan-img') : null;
  if (!box || !img) return;
  pan.p = Math.min(1, Math.max(0, state.panP));
  pan.dir = state.panDir || 1;

  const draw = () => {
    if (!img.naturalWidth) return;
    const fit = panOffset(box, img, pan.p);
    pan.travel = fit.travel;
    img.style.transform = `translate3d(${fit.x * fit.travel}px, 0, 0)`;
  };

  draw();
  img.addEventListener('load', draw, { once: true });

  const step = (now) => {
    if (!pan.last) pan.last = now;
    const dt = Math.min(0.1, (now - pan.last) / 1000);
    pan.last = now;
    pan.p += (dt / PAN_SECS) * pan.dir;
    if (pan.p >= 1) {
      pan.p = 1;
      pan.dir = -1;
    } else if (pan.p <= 0) {
      pan.p = 0;
      pan.dir = 1;
    }
    state.panP = pan.p;
    state.panDir = pan.dir;
    draw();
    pan.raf = requestAnimationFrame(step);
  };
  pan.raf = requestAnimationFrame(step);
}

/* The picture is the view the visitor saw when they pressed the button. */
function grabFrame() {
  const video = document.querySelector('.cam-video');
  if (video && video.videoWidth) {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  const box = panBox();
  const img = box ? box.querySelector('.cam-pan-img') : null;
  if (!box || !img || !img.naturalWidth) return null;
  const fit = panOffset(box, img, pan.p);
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(fit.w * dpr);
  canvas.height = Math.round(fit.h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(
    img,
    fit.x * fit.travel * dpr,
    (canvas.height - img.naturalHeight * fit.scale * dpr) / 2,
    img.naturalWidth * fit.scale * dpr,
    img.naturalHeight * fit.scale * dpr
  );
  return canvas.toDataURL('image/jpeg', 0.92);
}

function fit() {
  const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  document.documentElement.style.setProperty('--fit', String(scale));
}

function syncInterests() {
  document.querySelectorAll('.interest').forEach((card) => {
    const on = state.selected.has(card.dataset.id);
    card.setAttribute('aria-pressed', String(on));
    const mark = card.querySelector('.interest-mark');
    if (mark) mark.innerHTML = on ? ICONS.check : ICONS.plus;
  });
}

function reset() {
  state.screen = 'welcome';
  state.selected = new Set(['history']);
  state.stop = 0;
  state.expanded = false;
  state.descOpen = false;
  state.phone = 'stop';
  state.dir = 'forward';
  state.scanning = false;
  state.started = false;
  state.videoTime = 0;
  state.panP = 0;
  state.panDir = 1;
  state.shot = null;
  state.photos = [null, null, null];
  stopPan();
  render();
}

function scan() {
  if (state.scanning) return;
  state.scanning = true;
  const box = document.querySelector('.qr-box');
  box?.classList.add('is-scanning');
  window.setTimeout(() => {
    state.scanning = false;
    state.screen = 'stage';
    state.phone = 'stop';
    state.stop = 0;
    state.expanded = false;
    state.descOpen = false;
    state.started = false;
    state.dir = 'forward';
    render();
  }, 760);
}

function goStop(index, dir) {
  state.stop = index;
  // Keep the choice the visitor made on the last stop: open stays open, closed stays closed.
  state.expanded = state.descOpen;
  state.phone = 'stop';
  state.dir = dir;
  render();
}

function goBack() {
  if (state.screen === 'stage') {
    if (state.phone === 'prompt') {
      state.phone = 'camera';
      render();
    } else if (state.phone !== 'stop') {
      state.phone = 'stop';
      state.dir = 'back';
      render();
    } else if (state.stop > 0) {
      goStop(state.stop - 1, 'back');
    } else {
      state.screen = 'route';
      render();
    }
    return;
  }
  if (state.screen === 'route') {
    state.screen = 'interests';
    render();
  } else if (state.screen === 'interests') {
    state.screen = 'welcome';
    render();
  }
}

/* ----------------------------------------------------------------- events */

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-act]');
  if (!target || target.disabled) return;
  const action = target.dataset.act;

  if (action === 'start') {
    state.screen = 'interests';
    render();
  } else if (action === 'back') {
    goBack();
  } else if (action === 'interest') {
    const id = target.dataset.id;
    if (state.selected.has(id)) state.selected.delete(id);
    else state.selected.add(id);
    syncInterests();
  } else if (action === 'build') {
    state.screen = 'route';
    render();
  } else if (action === 'scan') {
    scan();
  } else if (action === 'phone-back') {
    if (state.stop > 0) goStop(state.stop - 1, 'back');
    else {
      state.screen = 'route';
      render();
    }
  } else if (action === 'start-route') {
    state.started = true;
    goStop(0, 'forward');
  } else if (action === 'next-stop') {
    goStop(Math.min(state.stop + 1, PHONE_STOPS.length - 1), 'forward');
  } else if (action === 'toggle-desc') {
    state.expanded = !state.expanded;
    state.descOpen = state.expanded;
    const pageEl = document.querySelector('.phone-page');
    if (pageEl) pageEl.dataset.expanded = String(state.expanded);
    target.setAttribute('aria-expanded', String(state.expanded));
  } else if (action === 'camera') {
    if (!state.started) return; // the camera opens only on the route
    state.phone = 'camera';
    state.dir = 'forward';
    state.videoTime = 0;
    state.panP = 0;
    state.panDir = 1;
    render();
  } else if (action === 'camera-back') {
    state.phone = 'stop';
    state.dir = 'back';
    render();
  } else if (action === 'shutter') {
    const video = document.querySelector('.cam-video');
    if (video) state.videoTime = video.currentTime;
    state.shot = grabFrame() ?? state.shot;
    state.phone = 'prompt';
    render();
  } else if (action === 'save') {
    if (state.shot) state.photos[state.stop] = state.shot;
    state.phone = 'scrapbook';
    state.dir = 'forward';
    render();
  } else if (action === 'notnow') {
    state.shot = null;
    state.phone = 'scrapbook';
    state.dir = 'forward';
    render();
  } else if (action === 'scrapbook') {
    state.phone = 'scrapbook';
    state.dir = 'forward';
    render();
  } else if (action === 'scrapbook-back') {
    state.phone = 'stop';
    state.dir = 'back';
    render();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') goBack();
  if (event.key.toLowerCase() === 'r') reset();
});

let idleTimer;
function armIdle() {
  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if (state.screen !== 'welcome') reset();
  }, IDLE_MS);
}
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((name) => {
  window.addEventListener(name, armIdle, { passive: true });
});

window.addEventListener('resize', fit);
render();
armIdle();
