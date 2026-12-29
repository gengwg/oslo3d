// interface text is keyed by its English form; place cards carry both languages (see places.js)
const CODE = 'nb', NAME = 'Norsk', KEY = 'oslo-lang';
const LOC = {
  'Oslo in 3D': 'Oslo i 3D', 'Central Oslo, from the Royal Palace to the Opera House, rebuilt from real map data. How do you want to see it?': 'Sentrums-Oslo, fra Slottet og Karl Johans gate til Operahuset og Bjørvika, gjenoppbygd fra ekte kartdata. Hvordan vil du se byen?',
  'Ride': 'Sykle', 'Cycle through the streets': 'Sykl gjennom gatene', 'Fly': 'Fly', 'See the city from the air': 'Se byen fra luften', 'Tram': 'Trikk', 'Across the city on tram 12': 'Tvers gjennom byen med trikk 12', 'Tour': 'Omvisning', 'Sit back and be shown around': 'Len deg tilbake og bli vist rundt',
  'Day': 'Dag', 'Dusk': 'Skumring', 'Night': 'Natt', 'Clear': 'Klart', 'Rain': 'Regn', 'Snow': 'Snø', 'Fireworks': 'Fyrverkeri', 'Sound': 'Lyd', 'Places': 'Steder', 'About': 'Om', 'City centre': 'Sentrum', 'Whole map': 'Hele kartet',
  'Left': 'Venstre', 'Right': 'Høyre', 'Brake': 'Brems', 'Pedal': 'Tråkk', 'Go': 'Framover', 'Back': 'Tilbake', 'Up': 'Opp', 'Down': 'Ned', 'steer': 'styr', 'faster': 'raskere', 'bell': 'bjelle', 'forward': 'framover', 'up, down': 'opp, ned', 'look around': 'se deg rundt', 'next place': 'neste sted', 'Drag': 'Dra', 'Space': 'Mellomrom', 'pedal': 'tråkke', 'brake': 'bremse',
  'Map data ©': 'Kartdata ©', 'OpenStreetMap contributors': 'OpenStreetMap-bidragsytere', 'km/h': 'km/t', 'Where to? You can click the map too': 'Hvor vil du? Du kan også klikke på kartet', 'About and sources': 'Om og kilder', 'Sources': 'Kilder', 'Note: ': 'Merk: ', 'Close': 'Lukk', 'Open the map': 'Åpne kartet', 'Controls': 'Kontroller', '3D scene of Oslo': '3D-visning av Oslo',
  'Loading the map': 'Laster kartet', 'Laying out the ground': 'Former terrenget', 'Paving streets, painting zebra crossings': 'Legger asfalt og maler fotgjengerfelt', 'Laying tram tracks': 'Legger trikkeskinner', 'Plastering the walls': 'Pusser veggene', 'Building the houses': 'Bygger husene', 'Building the landmarks': 'Bygger landemerkene', 'Planting trees, lighting lamps, starting the trams': 'Planter trær, tenner lykter og starter trikkene', 'Almost there': 'Straks fremme', 'Ready': 'Klar',
  'Something went wrong while loading. Refresh the page to try again.': 'Noe gikk galt under lastingen. Oppdater siden og prøv igjen.', 'This browser cannot show 3D (WebGL is unavailable). Try another browser or turn on hardware acceleration.': 'Denne nettleseren kan ikke vise 3D (WebGL mangler). Prøv en annen nettleser eller slå på maskinvareakselerasjon.',
};
const EN = {};
let saved = null; try { saved = localStorage.getItem(KEY); } catch { }
export const i18n = { lang: saved === 'en' || saved === CODE ? saved : (navigator.languages || [navigator.language || 'en']).some(l => l.toLowerCase().startsWith(CODE)) ? CODE : 'en' };
const local = () => i18n.lang === CODE;
export const t = s => (local() ? LOC : EN)[s] ?? s;
export const mapName = s => t(s);
export const placeText = p => local() ? { n: p.loc[0], t: p.loc[1], approx: p.approxLoc } : p;
export const loadingKB = n => local() ? `Laster kartet, ${n} kB mottatt` : `Loading the map, ${n} KB received`;
export function applyStatic() {
  document.documentElement.lang = i18n.lang; document.title = t('Oslo in 3D');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-a]')) e.setAttribute('aria-label', t(e.dataset.a));
  for (const e of document.querySelectorAll('[data-only]')) e.hidden = e.dataset.only !== i18n.lang;
  for (const e of document.querySelectorAll('.lang')) { e.textContent = local() ? 'English' : NAME; e.lang = local() ? 'en' : CODE; }
}
export function toggleLang() { i18n.lang = local() ? 'en' : CODE; try { localStorage.setItem(KEY, i18n.lang); } catch { } applyStatic(); }
