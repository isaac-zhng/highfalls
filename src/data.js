// Content and copy taken from the 10 design pages.

export const INTERESTS = [
  {
    id: 'history',
    icon: 'mill',
    title: 'Learn local history',
    desc: 'discover flour mills and the Erie Canal era',
  },
  {
    id: 'photos',
    icon: 'camera',
    title: 'Take great photos',
    desc: 'overlooks, bridges, waterfalls, and sunsets',
  },
  {
    id: 'wildlife',
    icon: 'bird',
    title: 'Spot local wildlife',
    desc: 'riverbanks and trails best for birdwatching and native plants',
  },
  {
    id: 'food',
    icon: 'food',
    title: 'Grab food & drinks',
    desc: 'local cafes, breweries, and hangout spots',
  },
];

export const ROUTE_STOPS = [
  { n: '01', name: 'Brown’s Race' },
  { n: '02', name: 'Pont de Rennes' },
  { n: '03', name: 'High Falls Overlook' },
];

export const PHONE_STOPS = [
  {
    n: '01',
    name: 'Brown’s Race',
    desc: 'A historic waterway that powered Rochester’s early mills. Look for stone mill buildings, the old raceway, and views into the gorge.',
  },
  {
    n: '02',
    name: 'Pont de Rennes',
    // The design page has no text for this stop, so this short line is new.
    desc: 'Walk out over the Genesee River on the old Pont de Rennes bridge. Look for the falls ahead and the mill ruins below the walkway.',
  },
  {
    n: '03',
    name: 'High Falls Overlook',
    desc: 'See Rochester’s 96-foot waterfall and the Genesee River gorge from above. Look for the historic mill buildings and layers of exposed rock along the cliffs.',
  },
];

/* Real places in the High Falls district. Coordinates are [lng, lat]. */
export const MAP = {
  center: [-77.6155, 43.1623],
  zoom: 17.4,
  stops: [
    { n: '01', name: 'Brown’s Race', lngLat: [-77.6166, 43.1613] },
    { n: '02', name: 'Pont de Rennes', lngLat: [-77.6158, 43.16242] },
    { n: '03', name: 'High Falls Overlook', lngLat: [-77.61408, 43.16136] },
  ],
  // One clean walk: 01 Brown’s Race, onto the bridge for 02, across it, then down
  // the east bank to 03. The line never goes back on itself.
  path: [
    [-77.6166, 43.1613],
    [-77.6169, 43.16153],
    [-77.6158, 43.16242],
    [-77.61475, 43.1633],
    [-77.6145, 43.1624],
    [-77.6143, 43.1618],
    [-77.61408, 43.16136],
  ],
};

export const ROUTE_NAME = 'History & Industry Route';
export const ROUTE_STATS = { stops: 3, mins: 35 };
export const PHOTO = '/assets/high-falls.jpg';
// The view from the High Falls Overlook, filmed from the overlook.
export const OVERLOOK_VIDEO = '/assets/high-falls-3.mp4';
// The view at the first two stops: one still photo the camera pans across.
// The overlook has a film instead.
export const STOP_VIEWS = ['/assets/browns-race.webp', '/assets/pont-de-rennes.webp'];
// Seconds for one sweep of a still photo, left to right.
export const PAN_SECS = 20;
