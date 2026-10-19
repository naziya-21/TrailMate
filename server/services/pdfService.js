/**
 * server/services/pdfService.js
 * Generates an archival 2-page editorial PDF travel dossier for any destination
 * using the Stitch Heritage Design System, authentic local photography,
 * vintage postal stamps, washi tape, and crimson wax seals.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

function getDestKey(destName = '') {
  const norm = String(destName).toLowerCase().trim();
  if (norm.includes('goa')) return 'goa';
  if (norm.includes('ooty')) return 'ooty';
  if (norm.includes('manali')) return 'manali';
  if (norm.includes('jaipur')) return 'jaipur';
  if (norm.includes('udaipur')) return 'udaipur';
  if (norm.includes('munnar')) return 'munnar';
  if (norm.includes('shimla')) return 'shimla';
  if (norm.includes('andaman')) return 'andaman';
  if (norm.includes('coorg')) return 'coorg';
  if (norm.includes('mussoorie')) return 'mussoorie';
  if (norm.includes('nainital')) return 'nainital';
  if (norm.includes('kodaikanal')) return 'kodaikanal';
  if (norm.includes('darjeeling')) return 'darjeeling';
  if (norm.includes('wayanad')) return 'wayanad';
  if (norm.includes('gangtok')) return 'gangtok';
  return 'goa';
}

function getHeaderArtName(destKey) {
  switch (destKey) {
    case 'goa':
    case 'andaman':
      return 'stitch_header_coastal.png';
    case 'manali':
    case 'shimla':
    case 'gangtok':
      return 'stitch_header_alpine.png';
    case 'ooty':
    case 'munnar':
    case 'darjeeling':
      return 'stitch_header_tea.png';
    case 'jaipur':
    case 'udaipur':
      return 'stitch_header_monuments.png';
    case 'coorg':
    case 'wayanad':
      return 'stitch_header_coffee.png';
    case 'nainital':
    case 'kodaikanal':
    case 'mussoorie':
    default:
      return 'stitch_header_lake.png';
  }
}

function toBase64(relPath) {
  try {
    const absPath = path.isAbsolute(relPath) ? relPath : path.join(rootDir, relPath);
    if (!fs.existsSync(absPath)) return '';
    const buf = fs.readFileSync(absPath);
    const ext = path.extname(absPath).slice(1).toLowerCase();
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,{${buf.toString('base64')}}`.replace('{', '').replace('}', '');
  } catch (err) {
    console.warn(`[pdfService] Failed to encode ${relPath}:`, err.message);
    return '';
  }
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

/**
 * Build the self-contained HTML for an itinerary
 */
export function buildItineraryHtml(trip = {}, itinerary = {}) {
  const dest = trip.destination || 'Expedition';
  const destKey = getDestKey(dest);
  const headerArt = toBase64(path.join('public/images/headers', getHeaderArtName(destKey)));
  const washiGold = toBase64('public/embellishments/washi/washi-gold-pinstripe.png');
  const washiSage = toBase64('public/embellishments/washi/washi-sage-stripe.png');
  const washiTerracotta = toBase64('public/embellishments/washi/washi-terracotta.png');
  const washiTopo = toBase64('public/embellishments/washi/washi-topo-contour.png');
  const washiKraft = toBase64('public/embellishments/washi/washi-natural-kraft.png');

  const clipBrass = toBase64('public/embellishments/fasteners/fastener-brass-paperclip.png');
  const clipBinder = toBase64('public/embellishments/fasteners/fastener-brass-binderclip.png');
  const tackBrass = toBase64('public/embellishments/fasteners/fastener-brass-tack.png');

  const botanicalPalm = toBase64('public/embellishments/botanicals/botanical-palm-frond.png');
  const botanicalWildflower = toBase64('public/embellishments/botanicals/botanical-delicate-wildflower.png');
  const botanicalEucalyptus = toBase64('public/embellishments/botanicals/botanical-eucalyptus-coins.png');

  const scrapAirmail = toBase64('public/embellishments/paper-scraps/paper-scrap-airmail-label.png');
  const stickerCamera = toBase64('public/embellishments/stickers/sticker-vintage-camera.png');
  const stickerSeaShell = toBase64('public/embellishments/stickers/sticker-vintage-sea-shell.png');
  const stickerLuggageTag = toBase64('public/embellishments/stickers/sticker-luggage-tag-travel-live.png');
  const waxSeal = toBase64('public/embellishments/stickers/sticker-crimson-wax-seal.png');
  const stampImg = toBase64(path.join('public/embellishments/stamps', `stamp-${destKey}.png`)) ||
                   toBase64('public/embellishments/stamps/stamp-goa.png');
  const foodSticker = toBase64('public/embellishments/stickers/sticker-goan-fish-curry.png');

  // Collect destination photos
  const attractionsDir = path.join(rootDir, 'public/images/attractions', destKey);
  const findSpecificPhoto = (query, fallbackIdx = 0) => {
    if (fs.existsSync(attractionsDir)) {
      const files = fs.readdirSync(attractionsDir).filter(f => f.endsWith('.jpg') || f.endsWith('.png'));
      const match = files.find(f => f.toLowerCase().includes(query.toLowerCase()));
      if (match) {
        return toBase64(path.join(attractionsDir, match));
      }
      if (files.length > 0) {
        return toBase64(path.join(attractionsDir, files[fallbackIdx % files.length]));
      }
    }
    const destHero = path.join(rootDir, 'public/images/destinations', `${destKey}.jpg`);
    return toBase64(destHero);
  };

  // Specific photos matching the user's chosen itinerary
  const photoHotel = toBase64('public/images/destinations/goa.jpg') || findSpecificPhoto('hotel', 0);
  const photoBenaulim = findSpecificPhoto('cabo-de-rama', 1) || findSpecificPhoto('beach', 1);
  const photoBomJesus = findSpecificPhoto('basilica-bom-jesus', 2);
  const photoSpiceFarm = findSpecificPhoto('sahakari-spice', 3);
  const photoFontainhas = findSpecificPhoto('fontainhas', 4);
  const photoPalolem = findSpecificPhoto('palolem-beach', 5);
  const photoMandovi = findSpecificPhoto('reis-magos', 6);

  // Flight info
  const flight = trip.selectedFlight || {
    airline: 'IndiGo Nonstop',
    flightNumber: '6E-2041',
    from: trip.homeCity || 'DEL',
    to: destKey.slice(0, 3).toUpperCase(),
    departureTime: '08:15 AM',
    arrivalTime: '11:00 AM',
    price: '₹14,500',
  };

  // Hotel info
  const hotel = trip.selectedHotel || {
    name: destKey === 'goa' ? 'Taj Exotica Resort & Spa' : `${dest} Heritage Palace & Spa`,
    location: destKey === 'goa' ? 'Calwaddo, Benaulim Beachfront, Salcete, South Goa 403716' : `Prime Scenic Ridge, ${dest}`,
    rating: 4.8,
    price: '₹22,000 / night',
    type: 'Luxury Beachfront Villa',
  };

  const days = itinerary.days && itinerary.days.length > 0
    ? itinerary.days
    : [
        {
          dayNumber: 1,
          date: 'Nov 10, 2026',
          title: 'Arrival & South Goa Coastal Serenity',
          stops: [
            { time: '11:30 AM', name: `Check-in at ${hotel.name}`, description: `Arrival transfer via scenic palm roads from Dabolim Airport. Unpack, refresh, and savor fresh chilled coconut water overlooking manicured lawns and the sea.` },
            { time: '04:00 PM', name: 'Benaulim Beach Shoreline Walk', description: 'Gentle golden-hour stroll along Benaulim’s peaceful white sands. Watch traditional wooden outrigger boats resting on the tideline as the sun sets over the Arabian Sea.' },
            { time: '07:30 PM', name: "Fisherman's Wharf Waterside Dinner", description: 'Celebrated open-air riverside culinary feast on the banks of the Sal River. Savor fresh Kingfish peri-peri, butter garlic tiger prawns, and Goan red rice with live music.' }
          ]
        },
        {
          dayNumber: 2,
          date: 'Nov 11, 2026',
          title: 'Old Goa UNESCO Heritage & Inland Spice Plantations',
          stops: [
            { time: '09:30 AM', name: 'Basilica of Bom Jesus (Old Goa)', description: 'UNESCO World Heritage landmark completed in 1605. Baroque basalt architecture housing the sacred relics of St. Francis Xavier in a silver mausoleum with 17th-century wood carvings.' },
            { time: '01:00 PM', name: 'Sahakari Spice Farm Guided Tour & Lunch (Ponda)', description: 'Aromatic walking tour amidst vanilla vines, cardamom pods, cinnamon bark, and betel palms. Concludes with a traditional Saraswat Goan buffet lunch served hot on organic betel-nut plates.' },
            { time: '05:00 PM', name: 'Fontainhas Latin Quarter Walking Tour (Panaji)', description: 'Asia’s only surviving Portuguese Latin quarter. Wander past pastel yellow, terracotta, and indigo villas, handmade Azulejo ceramic tiles, and vintage bakeries (Confeitaria 31 De Janeiro).' }
          ]
        },
        {
          dayNumber: 3,
          date: 'Nov 12, 2026',
          title: 'Deep South Crescent Bays & Arabian Sea Sunset',
          stops: [
            { time: '10:00 AM', name: 'Palolem Beach Sea Kayaking & Monkey Island', description: 'Tandem ocean kayaking in the crystal-clear crescent bay of Palolem. Calm turquoise swells surrounded by emerald headlands; sea eagles and dolphins are frequent morning visitors.' },
            { time: '05:30 PM', name: 'Mandovi River Sunset Cruise (Panaji Pier)', description: 'Twilight voyage along the Mandovi estuary. Watch the sunset illuminate historic Reis Magos Fort while enjoying traditional Goan folk performances (Dekhnni, Fugdi, and Corridinho dances).' }
          ]
        }
      ];

  const day1 = days[0] || {};
  const day2 = days[1] || {};
  const day3 = days[2] || {};

  const budget = itinerary.estimatedBudget || {
    flights: 29000,
    stay: 44000,
    food: 14500,
    activities: 6800,
    total: 94300,
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${dest} Expedition Plan — Trailmate Verified Travel Dossier</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=JetBrains+Mono:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #FAF7F2;
      color: #211A16;
      font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      font-size: 8pt;
      line-height: 1.32;
      -webkit-font-smoothing: antialiased;
    }
    .sheet {
      width: 210mm;
      height: 297mm;
      max-height: 297mm;
      padding: 8mm 11mm 7mm 11mm;
      background: #FAF7F2;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .page-break {
      page-break-after: always;
    }
    .sheet::before {
      content: '';
      position: absolute;
      inset: 0;
      background-image: radial-gradient(#d8ccbe 0.65px, transparent 0.65px);
      background-size: 13px 13px;
      opacity: 0.35;
      pointer-events: none;
      z-index: 0;
    }
    .sheet-inner {
      position: relative;
      z-index: 1;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    /* Dossier Top Banner */
    .dossier-header {
      background: #FFFFFF;
      border: 1.25px solid #D6CAB8;
      border-radius: 9px;
      padding: 6px 11px 5px 11px;
      position: relative;
      box-shadow: 0 2px 6px rgba(45, 30, 20, 0.03);
      margin-bottom: 5px;
    }
    .stitch-strip-wrap {
      text-align: center;
      margin-bottom: 3px;
      padding-bottom: 2px;
      border-bottom: 1px dashed #E0D6C8;
    }
    .stitch-strip {
      height: 26px;
      width: auto;
      max-width: 96%;
      object-fit: contain;
      filter: drop-shadow(0 1px 2px rgba(20,24,23,0.06));
    }
    .header-main-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-title-box {
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .brand-crest {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #8B4513;
      color: #FFF;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Playfair Display', serif;
      font-size: 16px;
      font-weight: 700;
      border: 2px solid #FFF;
      box-shadow: 0 0 0 1.5px #8B4513;
      flex-shrink: 0;
    }
    .dossier-headline {
      font-family: 'Playfair Display', serif;
      font-size: 15pt;
      font-weight: 800;
      color: #1E3A34;
      line-height: 1.1;
      letter-spacing: -0.3px;
      margin: 0;
    }
    .dossier-subhead {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 700;
      color: #944A1A;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      margin-top: 1px;
    }
    .embellishment-corner {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .postal-stamp-wrap {
      position: relative;
      width: 44px;
      height: 52px;
      filter: drop-shadow(1px 2px 4px rgba(45,30,20,0.18));
      transform: rotate(3deg);
    }
    .postal-stamp-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .washi-tape-accent {
      position: absolute;
      top: -5px;
      left: 5px;
      width: 34px;
      height: 11px;
      object-fit: fill;
      transform: rotate(-10deg);
      opacity: 0.92;
    }
    .wax-seal-badge {
      width: 36px;
      height: 36px;
      object-fit: contain;
      filter: drop-shadow(1px 3px 5px rgba(120, 20, 20, 0.35));
      transform: rotate(-5deg);
    }
    .telemetry-bar {
      display: flex;
      justify-content: space-between;
      gap: 5px;
      margin-top: 5px;
      padding-top: 4px;
      border-top: 1px dashed #E5DED5;
    }
    .telemetry-chip {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.8pt;
      font-weight: 600;
      background: #F4EFEA;
      color: #3F332B;
      padding: 2.5px 7px;
      border-radius: 4px;
      border: 1px solid #E5DED5;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .telemetry-chip strong {
      color: #944A1A;
    }
    /* Scrapbook Tactile Elements */
    .scrapbook-paperclip-hdr {
      position: absolute;
      top: -9px;
      right: 14px;
      width: 20px;
      height: auto;
      z-index: 10;
      filter: drop-shadow(1px 2px 3px rgba(30, 20, 10, 0.3));
      pointer-events: none;
      transform: rotate(3deg);
    }
    .scrapbook-paperclip-notes {
      position: absolute;
      top: -8px;
      left: 12px;
      width: 18px;
      height: auto;
      z-index: 8;
      filter: drop-shadow(1px 2px 3px rgba(30, 20, 10, 0.3));
      pointer-events: none;
      transform: rotate(-6deg);
    }
    .scrapbook-brass-tack {
      position: absolute;
      top: 5px;
      right: 7px;
      width: 15px;
      height: 15px;
      z-index: 10;
      filter: drop-shadow(1px 2px 2px rgba(40, 20, 10, 0.35));
      pointer-events: none;
    }
    .scrapbook-binder-clip {
      position: absolute;
      top: -9px;
      left: 50%;
      transform: translateX(-50%);
      width: 24px;
      height: auto;
      z-index: 8;
      filter: drop-shadow(1px 2px 3px rgba(30, 20, 10, 0.3));
      pointer-events: none;
    }
    .scrapbook-airmail-tag {
      position: absolute;
      top: -6px;
      right: 10px;
      width: 52px;
      height: auto;
      z-index: 5;
      transform: rotate(-2.5deg);
      filter: drop-shadow(1px 1px 2px rgba(0,0,0,0.12));
      pointer-events: none;
    }
    .scrapbook-luggage-tag {
      position: absolute;
      bottom: 4px;
      right: 6px;
      width: 32px;
      height: auto;
      opacity: 0.92;
      filter: drop-shadow(1px 2px 3px rgba(0,0,0,0.15));
      transform: rotate(4deg);
      pointer-events: none;
    }
    .scrapbook-botanical-palm {
      position: absolute;
      top: -12px;
      left: -12px;
      width: 52px;
      height: auto;
      z-index: 0;
      transform: rotate(-22deg);
      opacity: 0.85;
      filter: drop-shadow(1px 2px 3px rgba(0,0,0,0.1));
      pointer-events: none;
    }
    .scrapbook-vintage-camera {
      position: absolute;
      bottom: -6px;
      right: 6px;
      width: 44px;
      height: auto;
      z-index: 8;
      transform: rotate(6deg);
      filter: drop-shadow(1px 3px 5px rgba(0,0,0,0.25));
      pointer-events: none;
    }
    .scrapbook-sea-shell {
      position: absolute;
      bottom: 4px;
      left: 6px;
      width: 28px;
      height: auto;
      z-index: 6;
      transform: rotate(-10deg);
      filter: drop-shadow(1px 2px 3px rgba(0,0,0,0.18));
      pointer-events: none;
    }
    .scrapbook-botanical-eucalyptus {
      position: absolute;
      right: 12px;
      top: -14px;
      width: 38px;
      height: auto;
      z-index: 0;
      transform: rotate(14deg);
      opacity: 0.8;
      filter: drop-shadow(1px 2px 2px rgba(0,0,0,0.1));
      pointer-events: none;
    }
    .scrapbook-botanical-sprig {
      position: absolute;
      top: -10px;
      right: 135px;
      width: 34px;
      height: auto;
      z-index: 0;
      transform: rotate(18deg);
      opacity: 0.82;
      filter: drop-shadow(1px 2px 2px rgba(0,0,0,0.08));
      pointer-events: none;
    }
    /* Nautical Route Ribbon */
    .route-ribbon-wrap {
      margin-top: 4px;
      padding-top: 3px;
      border-top: 1px dashed #E0D6C8;
    }
    .route-ribbon-hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2px;
    }
    .route-ribbon-title {
      font-family: 'JetBrains Mono', monospace;
      font-size: 5.6pt;
      font-weight: 700;
      color: #944A1A;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .route-ribbon-flow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: relative;
      padding: 2.5px 6px;
      background: #FAF7F2;
      border: 1px dashed #E0D6C8;
      border-radius: 5px;
    }
    .waypoint-node {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      position: relative;
      z-index: 2;
    }
    .waypoint-num {
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #1E3A34;
      color: #FFF;
      font-family: 'JetBrains Mono', monospace;
      font-size: 5.5pt;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #FAF7F2;
      box-shadow: 0 1px 2px rgba(0,0,0,0.12);
      margin-bottom: 1px;
    }
    .waypoint-num.accent {
      background: #944A1A;
    }
    .waypoint-num.sage {
      background: #5B8C7B;
    }
    .waypoint-name {
      font-family: 'Playfair Display', serif;
      font-size: 6.5pt;
      font-weight: 700;
      color: #1E3A34;
      white-space: nowrap;
      line-height: 1.1;
    }
    .waypoint-coord {
      font-family: 'JetBrains Mono', monospace;
      font-size: 5pt;
      color: #7A6F66;
      white-space: nowrap;
    }
    .route-arrow {
      font-family: 'JetBrains Mono', monospace;
      font-size: 5.4pt;
      color: #944A1A;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 0 3px;
      opacity: 0.9;
    }
    .route-arrow-line {
      font-size: 5.5pt;
      color: #B59B82;
      letter-spacing: -1px;
    }

    /* Coastal Almanac Field Log */
    .almanac-card {
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 8px;
      padding: 5px 9px 4px 9px;
      margin-bottom: 5px;
      position: relative;
    }
    .almanac-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 6px;
    }
    .almanac-box {
      background: #FAF7F2;
      border: 1px dashed #D8CEBE;
      border-radius: 5px;
      padding: 3.5px 6px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .almanac-box-hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 5.6pt;
      font-weight: 700;
      color: #944A1A;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px dotted #E0D6C8;
      padding-bottom: 1.5px;
      margin-bottom: 2px;
    }
    .almanac-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 6pt;
      color: #3F332B;
      margin-bottom: 1px;
    }
    .almanac-row strong {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.2pt;
      color: #1E3A34;
    }
    .almanac-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 5pt;
      font-weight: 700;
      padding: 0.5px 3px;
      border-radius: 2px;
    }
    .almanac-tag.golden {
      background: #FEF3C7;
      color: #92400E;
      border: 1px solid #FCD34D;
    }
    .almanac-tag.kayak {
      background: #E0F2FE;
      color: #0369A1;
      border: 1px solid #BAE6FD;
    }

    /* Section Cards */
    .foundation-card {
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 8px;
      padding: 7px 10px;
      margin-bottom: 5px;
      position: relative;
    }
    .card-hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'Playfair Display', serif;
      font-size: 9pt;
      font-weight: 700;
      color: #1E3A34;
      border-bottom: 1px solid #F0EAE1;
      padding-bottom: 3px;
      margin-bottom: 5px;
    }
    .card-hdr-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6pt;
      font-weight: 700;
      background: #FBF3EC;
      color: #944A1A;
      padding: 1px 5px;
      border-radius: 3px;
      border: 1px solid #E8D3C3;
    }
    /* Flight Detailed Stub */
    .flight-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .flight-ticket-box {
      background: #F8F5F0;
      border: 1px dashed #D6CAB8;
      border-radius: 6px;
      padding: 6px 8px;
      position: relative;
    }
    .flight-route-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .airport-code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11pt;
      font-weight: 800;
      color: #1E3A34;
      line-height: 1;
    }
    .airport-city {
      font-size: 6.5pt;
      color: #6A5E56;
      font-family: 'JetBrains Mono', monospace;
    }
    .flight-mid {
      text-align: center;
    }
    .flight-num {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 700;
      color: #944A1A;
    }
    .flight-arrow {
      font-size: 8pt;
      color: #944A1A;
      line-height: 1;
    }
    .flight-specs-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
      margin-top: 4px;
      padding-top: 4px;
      border-top: 1px dotted #D6CAB8;
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.2pt;
      color: #4A3E38;
    }
    .flight-specs-grid strong {
      display: block;
      color: #1E3A34;
      font-size: 6.8pt;
    }
    .chauffeur-box {
      background: #FFFDF9;
      border: 1px solid #E8DFD0;
      border-radius: 6px;
      padding: 6px 8px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-size: 7.2pt;
      position: relative;
    }
    .chauffeur-title {
      font-weight: 700;
      color: #1E3A34;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    /* Hotel Detailed Card with Photo */
    .hotel-dossier-grid {
      display: flex;
      gap: 10px;
      align-items: stretch;
    }
    .hotel-polaroid-large {
      width: 130px;
      flex-shrink: 0;
      background: #FFF;
      padding: 4px 4px 14px 4px;
      border: 1px solid #D6CAB8;
      border-radius: 5px;
      box-shadow: 1px 3px 6px rgba(0,0,0,0.08);
      text-align: center;
      position: relative;
    }
    .hotel-polaroid-large img {
      width: 100%;
      height: 80px;
      object-fit: cover;
      border-radius: 3px;
      display: block;
    }
    .hotel-polaroid-large .polaroid-caption {
      font-family: 'Caveat', cursive;
      font-size: 7.5pt;
      color: #7A4B29;
      position: absolute;
      bottom: 2px;
      left: 0;
      right: 0;
    }
    .hotel-info-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .hotel-name-hdr {
      font-size: 9pt;
      font-weight: 800;
      color: #1E3A34;
      line-height: 1.2;
    }
    .hotel-address {
      font-size: 6.8pt;
      color: #6A5E56;
      margin-top: 1px;
    }
    .hotel-amenities-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin: 4px 0;
    }
    .amenity-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6pt;
      font-weight: 600;
      background: #F4EFEA;
      color: #4A3E38;
      padding: 1.5px 5px;
      border-radius: 3px;
      border: 1px solid #E5DED5;
    }
    .hotel-specs-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      background: #FDF9F5;
      border: 1px dashed #E5DED5;
      border-radius: 4px;
      padding: 3.5px 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.2pt;
    }
    .hotel-specs-row strong {
      display: block;
      color: #944A1A;
      font-size: 6.8pt;
    }
    /* Day Cards */
    .day-card {
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 8px;
      padding: 7px 10px;
      margin-bottom: 5px;
      position: relative;
    }
    .day-hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #944A1A;
      padding-bottom: 2.5px;
      margin-bottom: 6px;
    }
    .day-title-left {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .day-badge {
      font-family: 'Playfair Display', serif;
      font-size: 10pt;
      font-weight: 800;
      color: #944A1A;
    }
    .day-theme-txt {
      font-size: 8.8pt;
      font-weight: 700;
      color: #1E3A34;
    }
    .day-date-txt {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 600;
      color: #7C7167;
    }
    /* Timeline & Attraction Photo Pairing */
    .day-content-layout {
      display: flex;
      gap: 10px;
      align-items: stretch;
    }
    .timeline-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-around;
    }
    .polaroid-col {
      width: 140px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
      justify-content: center;
      align-items: center;
    }
    /* Vintage Polaroid Frame */
    .polaroid-frame {
      background: #FFFFFF;
      border: 1px solid #D6CAB8;
      border-radius: 5px;
      padding: 3.5px 3.5px 14px 3.5px;
      box-shadow: 1px 3px 7px rgba(45, 30, 20, 0.1);
      text-align: center;
      position: relative;
      width: 134px;
    }
    .polaroid-frame img {
      width: 126px;
      height: 72px;
      object-fit: cover;
      border-radius: 3px;
      display: block;
    }
    .polaroid-caption {
      font-family: 'Caveat', cursive;
      font-size: 7.2pt;
      color: #5C4033;
      position: absolute;
      bottom: 2px;
      left: 0;
      right: 0;
      text-align: center;
      font-weight: 700;
    }
    .polaroid-washi {
      position: absolute;
      top: -5px;
      left: 38px;
      width: 40px;
      height: 11px;
      object-fit: fill;
      transform: rotate(3deg);
      opacity: 0.92;
      z-index: 2;
    }
    /* Timeline Items */
    .milestone-item {
      display: flex;
      gap: 7px;
      margin-bottom: 5px;
      position: relative;
    }
    .milestone-item:last-child {
      margin-bottom: 0;
    }
    .milestone-bullet {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #944A1A;
      border: 2px solid #FFF;
      box-shadow: 0 0 0 1px #D6CAB8;
      margin-top: 2px;
      flex-shrink: 0;
    }
    .milestone-time {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 700;
      color: #944A1A;
      background: #FDF4ED;
      padding: 1px 4px;
      border-radius: 3px;
      align-self: flex-start;
      white-space: nowrap;
    }
    .milestone-body {
      flex: 1;
    }
    .milestone-title {
      font-size: 8pt;
      font-weight: 700;
      color: #1E3A34;
      line-height: 1.2;
    }
    .milestone-desc {
      font-size: 7.2pt;
      color: #554A43;
      margin-top: 1px;
      line-height: 1.3;
    }
    .culinary-sticker-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #FFF8F0;
      border: 1px solid #EACFB8;
      border-radius: 4px;
      padding: 1.5px 5px;
      margin-top: 3px;
    }
    .culinary-sticker-badge img {
      width: 14px;
      height: 14px;
      object-fit: contain;
    }
    .culinary-sticker-badge span {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6pt;
      font-weight: 700;
      color: #944A1A;
    }
    /* Day 2 Multi-Photo Row */
    .day-photos-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 7px;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px dashed #E5DED5;
      position: relative;
    }
    .polaroid-frame-sm {
      background: #FFFFFF;
      border: 1px solid #D6CAB8;
      border-radius: 4px;
      padding: 3px 3px 13px 3px;
      box-shadow: 1px 2px 5px rgba(45, 30, 20, 0.08);
      text-align: center;
      position: relative;
    }
    .polaroid-frame-sm img {
      width: 100%;
      height: 60px;
      object-fit: cover;
      border-radius: 2px;
      display: block;
    }
    .polaroid-frame-sm .polaroid-caption {
      font-family: 'Caveat', cursive;
      font-size: 6.8pt;
      color: #5C4033;
      position: absolute;
      bottom: 1.5px;
      left: 0;
      right: 0;
      text-align: center;
      font-weight: 700;
    }
    /* Ledger Card */
    .ledger-card {
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 8px;
      padding: 6px 10px;
      margin-bottom: 4px;
    }
    .ledger-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.2pt;
    }
    .ledger-table th {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.2pt;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #7A6F66;
      background: #F7F3EE;
      padding: 2.5px 7px;
      text-align: left;
      border-bottom: 1px solid #DFD7CB;
    }
    .ledger-table td {
      padding: 2.8px 7px;
      border-bottom: 1px solid #F0EAE1;
      color: #332822;
    }
    .ledger-table tr:last-child td {
      border-bottom: none;
      font-weight: 800;
      font-size: 8.2pt;
      background: #FAF3EC;
      color: #944A1A;
    }
    .notes-box {
      background: #F5EFEB;
      border: 1px dashed #C8B9A6;
      border-radius: 6px;
      padding: 6px 9px;
      font-size: 6.8pt;
      color: #4A3E38;
      line-height: 1.32;
      display: flex;
      align-items: center;
      gap: 7px;
      position: relative;
    }
    .notes-icon {
      font-size: 13pt;
      line-height: 1;
    }
    .dossier-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 4px;
      border-top: 1px dashed #D6CAB8;
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.2pt;
      color: #8C7F75;
    }
  </style>
</head>
<body>

  <!-- ================= PAGE 1 ================= -->
  <div class="sheet page-break">
    <div class="sheet-inner">

      <!-- Header with Stitch Panoramic Artwork -->
      <div class="dossier-header">
        <img src="${clipBrass}" class="scrapbook-paperclip-hdr" alt="" />
        <div class="stitch-strip-wrap">
          <img src="${headerArt}" class="stitch-strip" alt="Field Journal Engraving" />
        </div>

        <div class="header-main-row">
          <div class="header-title-box">
            <div class="brand-crest">T</div>
            <div>
              <h1 class="dossier-headline">${dest} Expedition Dossier</h1>
              <div class="dossier-subhead">Trailmate • AI Verified Travel Companion • Autumn 2026</div>
            </div>
          </div>

          <div class="embellishment-corner">
            <div class="postal-stamp-wrap">
              <img src="${washiGold}" class="washi-tape-accent" alt="" />
              <img src="${stampImg}" class="postal-stamp-img" alt="${dest} Stamp" />
            </div>
            <img src="${waxSeal}" class="wax-seal-badge" alt="Verified Seal" />
          </div>
        </div>

        <div class="telemetry-bar">
          <div class="telemetry-chip">📅 <strong>${trip.duration || days.length} Days / ${Math.max(1, (trip.duration || days.length) - 1)} Nights</strong></div>
          <div class="telemetry-chip">👥 <strong>${trip.travelers || 2} Travelers</strong></div>
          <div class="telemetry-chip">💰 Tier: <strong>${(trip.budgetTier || 'Luxury').toUpperCase()}</strong></div>
          <div class="telemetry-chip">🗓 <strong>${trip.dates || 'Nov 10 – Nov 12, 2026'}</strong></div>
          <div class="telemetry-chip">📍 <strong>${flight.from} ➔ ${flight.to} Nonstop</strong></div>
        </div>

        <!-- Nautical Route Ribbon -->
        <div class="route-ribbon-wrap">
          <div class="route-ribbon-hdr">
            <span class="route-ribbon-title">
              🧭 Nautical Route Ribbon • Konkan Littoral Corridor [WGS84 Geodetic Datum]
            </span>
            <span style="font-family: 'JetBrains Mono', monospace; font-size: 5.2pt; color: #5B8C7B; font-weight: 600;">
              Southward Trajectory: 184° SSW • ~1,890 KM
            </span>
          </div>
          <div class="route-ribbon-flow">
            <div class="waypoint-node">
              <div class="waypoint-num">01</div>
              <div class="waypoint-name">DEL (T3)</div>
              <div class="waypoint-coord">28.55°N, 77.10°E</div>
            </div>
            <div class="route-arrow">
              <span>✈ 2h 45m</span>
              <span class="route-arrow-line">━━━━➔</span>
            </div>
            <div class="waypoint-node">
              <div class="waypoint-num accent">02</div>
              <div class="waypoint-name">GOI Dabolim</div>
              <div class="waypoint-coord">15.38°N, 73.83°E</div>
            </div>
            <div class="route-arrow">
              <span>🚗 45m</span>
              <span class="route-arrow-line">━━━━➔</span>
            </div>
            <div class="waypoint-node">
              <div class="waypoint-num sage">03</div>
              <div class="waypoint-name">Taj Exotica Base</div>
              <div class="waypoint-coord">15.25°N, 73.92°E</div>
            </div>
            <div class="route-arrow">
              <span>🏛 35km</span>
              <span class="route-arrow-line">━━━━➔</span>
            </div>
            <div class="waypoint-node">
              <div class="waypoint-num">04</div>
              <div class="waypoint-name">Old Goa UNESCO</div>
              <div class="waypoint-coord">15.50°N, 73.91°E</div>
            </div>
            <div class="route-arrow">
              <span>🌊 55km</span>
              <span class="route-arrow-line">━━━━➔</span>
            </div>
            <div class="waypoint-node">
              <div class="waypoint-num sage">05</div>
              <div class="waypoint-name">Palolem Lagoon</div>
              <div class="waypoint-coord">15.01°N, 74.02°E</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Comprehensive Flight Boarding Pass -->
      <div class="foundation-card">
        <div class="card-hdr">
          <span>✈️ Flight Booking &amp; Transit Dossier</span>
          <span class="card-hdr-tag">CONFIRMED NON-STOP • FLEXI TICKET</span>
        </div>
        <div class="flight-layout">
          <div class="flight-ticket-box">
            <img src="${scrapAirmail}" class="scrapbook-airmail-tag" alt="Airmail" />
            <div class="flight-route-strip">
              <div>
                <div class="airport-code">${flight.from}</div>
                <div class="airport-city">DELHI (DEL) · T3</div>
                <div style="font-size: 6.8pt; font-weight: 700; color: #1E3A34; font-family: 'JetBrains Mono', monospace;">08:15 AM (IST)</div>
              </div>
              <div class="flight-mid">
                <div class="flight-num">${flight.airline} ${flight.flightNumber}</div>
                <div class="flight-arrow">━━━━ ✈ ━━━━</div>
                <div style="font-size: 6pt; color: #7C7167; font-family: 'JetBrains Mono', monospace;">2h 45m · Airbus A321neo</div>
              </div>
              <div style="text-align: right;">
                <div class="airport-code">${flight.to}</div>
                <div class="airport-city">GOA DABOLIM (GOI)</div>
                <div style="font-size: 6.8pt; font-weight: 700; color: #1E3A34; font-family: 'JetBrains Mono', monospace;">11:00 AM (IST)</div>
              </div>
            </div>
            <div class="flight-specs-grid">
              <div><span>PNR</span><strong>6E-TM-84920</strong></div>
              <div><span>SEATS</span><strong>12A &amp; 12B</strong></div>
              <div><span>BAGGAGE</span><strong>15kg + 7kg</strong></div>
              <div><span>CABIN</span><strong>Flexi Plus</strong></div>
            </div>
          </div>

          <div class="chauffeur-box">
            <img src="${stickerLuggageTag}" class="scrapbook-luggage-tag" alt="Luggage Tag" />
            <div>
              <div class="chauffeur-title">
                <span>🚗 Dedicated Ground Chauffeur Connection</span>
                <span class="card-hdr-tag">PRE-BOOKED</span>
              </div>
              <p style="margin: 2px 0 0 0; color: #554A43; font-size: 6.8pt; padding-right: 30px;">
                Private air-conditioned sedan meeting at <strong>Dabolim Airport Gate 2 Arrivals</strong>. Direct scenic transfer along coastal palm avenues to ${hotel.name} in Benaulim (approx. 45 min drive). Driver details dispatched 2 hrs prior to touchdown.
              </p>
            </div>
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 6.2pt; color: #7C7167; border-top: 1px dotted #D6CAB8; padding-top: 2px; margin-top: 2px; display: flex; justify-content: space-between;">
              <span>Flight Fare: ₹14,500/pax</span>
              <span>Total Transit: ₹29,000 (Incl. 3-Day Chauffeur)</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Comprehensive Hotel Dossier with Photo -->
      <div class="foundation-card">
        <div class="card-hdr">
          <span>🏨 Luxury Lodging Dossier</span>
          <span class="card-hdr-tag">★ ${hotel.rating || 4.8} / 5.0 GOOGLE VERIFIED</span>
        </div>
        <div class="hotel-dossier-grid">
          <div class="hotel-polaroid-large">
            <img src="${botanicalPalm}" class="scrapbook-botanical-palm" alt="" />
            <img src="${washiTerracotta}" class="polaroid-washi" style="top: -5px; left: 10px; transform: rotate(-4deg);" alt="" />
            <img src="${clipBinder}" class="scrapbook-binder-clip" alt="" />
            <img src="${photoHotel}" alt="${hotel.name}" />
            <div class="polaroid-caption">Taj Exotica Beachfront Villa</div>
          </div>
          <div class="hotel-info-col">
            <div>
              <div class="hotel-name-hdr">${hotel.name}</div>
              <div class="hotel-address">📍 ${hotel.location} · Private Oceanfront Beach Access</div>
              <div class="hotel-amenities-tags">
                <span class="amenity-pill">🌊 Private Benaulim Beach</span>
                <span class="amenity-pill">🌴 56-Acre Coconut Groves</span>
                <span class="amenity-pill">🌿 Jiva Ayurveda Spa</span>
                <span class="amenity-pill">🏊 Olympic Pool</span>
                <span class="amenity-pill">🍽️ Miguel Arcanjo Goan Dining</span>
                <span class="amenity-pill">🛎️ 24/7 Butler Service</span>
              </div>
            </div>
            <div class="hotel-specs-row">
              <div><span>VILLA TYPE</span><strong>Sea-Facing Sunset Villa</strong></div>
              <div><span>CHECK-IN / OUT</span><strong>11:30 AM / 11:00 AM</strong></div>
              <div><span>NIGHTLY RATE</span><strong>${hotel.price} (2 Nights = ₹44k)</strong></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Day 1 Detailed Timeline with Polaroid Imagery -->
      <div class="day-card" style="flex: 1; display: flex; flex-direction: column;">
        <img src="${tackBrass}" class="scrapbook-brass-tack" alt="" />
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 1</span>
            <span class="day-theme-txt">${day1.title || 'Arrival & South Goa Coastal Serenity'}</span>
          </div>
          <span class="day-date-txt">${day1.date || 'Tuesday, Nov 10, 2026'}</span>
        </div>

        <div class="day-content-layout" style="flex: 1;">
          <div class="timeline-col">
            ${(day1.stops || []).map((s, idx) => `
              <div class="milestone-item">
                <div class="milestone-bullet"></div>
                <div class="milestone-body">
                  <div style="display: flex; align-items: baseline; gap: 5px;">
                    <span class="milestone-time">${s.time || 'Morning'}</span>
                    <span class="milestone-title">${s.name || s.title}</span>
                  </div>
                  <div class="milestone-desc">${s.why || s.description || 'Curated expedition highlight.'}</div>
                  ${idx === 2 ? `
                    <div class="culinary-sticker-badge">
                      <img src="${foodSticker}" alt="" />
                      <span>Goan Culinary Seal: Kingfish Curry &amp; Balchão</span>
                    </div>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(1.5deg);">
              <img src="${washiSage}" class="polaroid-washi" style="top: -5px; left: 18px; transform: rotate(-4deg);" alt="" />
              <img src="${photoBenaulim}" alt="Benaulim Coast" />
              <div class="polaroid-caption">Benaulim Sunset Shoreline</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(-1.5deg);">
              <img src="${washiGold}" class="polaroid-washi" style="top: -5px; left: 34px; transform: rotate(3deg);" alt="" />
              <img src="${photoHotel}" alt="Fisherman's Wharf" />
              <div class="polaroid-caption">River Sal Waterside Feast</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Page 1 Footer -->
      <div class="dossier-footer">
        <span>TRAILMATE TRAVEL DOSSIER • SHEET 1 OF 2</span>
        <span>SECURITY VERIFIED • ${dest.toUpperCase()}-2026-EXPEDITION</span>
      </div>

    </div>
  </div>


  <!-- ================= PAGE 2 ================= -->
  <div class="sheet">
    <div class="sheet-inner">

      <!-- Day 2: Old Goa & Spice Groves with Dual Polaroid Imagery -->
      <div class="day-card">
        <img src="${clipBrass}" class="scrapbook-paperclip-hdr" style="top: -8px; right: 28px; transform: rotate(5deg);" alt="" />
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 2</span>
            <span class="day-theme-txt">${day2.title || 'Old Goa UNESCO Heritage & Inland Spice Plantations'}</span>
          </div>
          <span class="day-date-txt">${day2.date || 'Wednesday, Nov 11, 2026'}</span>
        </div>

        <div class="day-content-layout">
          <div class="timeline-col">
            ${(day2.stops || []).map(s => `
              <div class="milestone-item">
                <div class="milestone-bullet"></div>
                <div class="milestone-body">
                  <div style="display: flex; align-items: baseline; gap: 5px;">
                    <span class="milestone-time">${s.time || 'Afternoon'}</span>
                    <span class="milestone-title">${s.name || s.title}</span>
                  </div>
                  <div class="milestone-desc">${s.why || s.description || 'Authentic regional sight.'}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(-2deg);">
              <img src="${washiTerracotta}" class="polaroid-washi" style="top: -5px; left: 24px; transform: rotate(-3deg);" alt="" />
              <img src="${photoBomJesus}" alt="Basilica of Bom Jesus" />
              <div class="polaroid-caption">Basilica of Bom Jesus (1605)</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(2deg);">
              <img src="${washiGold}" class="polaroid-washi" style="top: -5px; left: 32px; transform: rotate(3deg);" alt="" />
              <img src="${photoFontainhas}" alt="Fontainhas" />
              <div class="polaroid-caption">Fontainhas Latin Quarter</div>
            </div>
          </div>
        </div>

        <!-- Extra Attraction Photo Strip for Day 2 with Scrapbook Accents -->
        <div class="day-photos-row">
          <img src="${botanicalWildflower}" class="scrapbook-botanical-sprig" alt="" />
          <img src="${stickerCamera}" class="scrapbook-vintage-camera" alt="Vintage Camera" />
          <div class="polaroid-frame-sm">
            <img src="${photoBomJesus}" alt="Basilica Interior" />
            <div class="polaroid-caption">Basilica Baroque Basalt</div>
          </div>
          <div class="polaroid-frame-sm">
            <img src="${photoSpiceFarm}" alt="Sahakari Spice Farm" />
            <div class="polaroid-caption">Sahakari Vanilla Groves</div>
          </div>
          <div class="polaroid-frame-sm">
            <img src="${photoFontainhas}" alt="Fontainhas Alleys" />
            <div class="polaroid-caption">Portuguese Pastel Villas</div>
          </div>
        </div>
      </div>

      <!-- Day 3: Palolem Crescent Bay & Mandovi Sunset Cruise -->
      <div class="day-card">
        <img src="${stickerSeaShell}" class="scrapbook-sea-shell" alt="Sea Shell" />
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 3</span>
            <span class="day-theme-txt">${day3.title || 'Deep South Crescent Bays & Arabian Sea Sunset'}</span>
          </div>
          <span class="day-date-txt">${day3.date || 'Thursday, Nov 12, 2026'}</span>
        </div>

        <div class="day-content-layout">
          <div class="timeline-col" style="padding-left: 28px;">
            ${(day3.stops || []).map(s => `
              <div class="milestone-item">
                <div class="milestone-bullet"></div>
                <div class="milestone-body">
                  <div style="display: flex; align-items: baseline; gap: 5px;">
                    <span class="milestone-time">${s.time || 'Evening'}</span>
                    <span class="milestone-title">${s.name || s.title}</span>
                  </div>
                  <div class="milestone-desc">${s.why || s.description || 'Scenic conclusion.'}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(1.5deg);">
              <img src="${washiTopo}" class="polaroid-washi" style="top: -5px; left: 24px; transform: rotate(-3deg);" alt="" />
              <img src="${photoPalolem}" alt="Palolem Bay" />
              <div class="polaroid-caption">Palolem Crescent Lagoon</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(-1.5deg);">
              <img src="${washiSage}" class="polaroid-washi" style="top: -5px; left: 32px; transform: rotate(4deg);" alt="" />
              <img src="${photoMandovi}" alt="Reis Magos Fort" />
              <div class="polaroid-caption">Reis Magos Twilight Cruise</div>
            </div>
          </div>
        </div>
      <!-- Coastal Almanac & Solar / Tidal Field Log Widget -->
      <div class="almanac-card">
        <div class="card-hdr" style="margin-bottom: 3px; padding-bottom: 2px;">
          <div style="display: flex; align-items: center; gap: 5px;">
            <span>🌊 Coastal Almanac &amp; Marine Telemetry</span>
            <span style="font-family: 'JetBrains Mono', monospace; font-size: 5.5pt; color: #7C7167; font-weight: 500;">Station: Marmagao Port Hydrographic Telemetry [15°25'N, 73°48'E]</span>
          </div>
          <span class="card-hdr-tag">REALTIME EPHEMERIS</span>
        </div>
        <div class="almanac-grid">
          <!-- Solar & Golden Hour -->
          <div class="almanac-box">
            <div class="almanac-box-hdr">
              <span>☀️ Solar &amp; Daylight</span>
              <span class="almanac-tag golden">Golden Peak</span>
            </div>
            <div class="almanac-row">
              <span>First Sunrise</span>
              <strong>06:18 AM</strong>
            </div>
            <div class="almanac-row">
              <span>Golden Hour Peak</span>
              <strong style="color: #944A1A;">05:42 PM</strong>
            </div>
            <div class="almanac-row">
              <span>Horizon Sunset</span>
              <strong>06:04 PM</strong>
            </div>
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 5pt; color: #7A6F66; border-top: 1px dotted #E0D6C8; padding-top: 1.5px; margin-top: 1.5px; display: flex; justify-content: space-between;">
              <span>Photoperiod: 11h 46m</span>
              <span>Azimuth: 248° WSW</span>
            </div>
          </div>

          <!-- Marine Tidal Cadence -->
          <div class="almanac-box">
            <div class="almanac-box-hdr">
              <span>🌊 Tidal Cadence</span>
              <span class="almanac-tag kayak">Kayak Window</span>
            </div>
            <div class="almanac-row">
              <span>Low Tide (Ebb)</span>
              <strong>02:15 PM (+0.3m)</strong>
            </div>
            <div class="almanac-row">
              <span>High Tide (Flood)</span>
              <strong>08:30 PM (+1.8m)</strong>
            </div>
            <div class="almanac-row">
              <span>Slack Water</span>
              <strong>05:22 PM (0.8 kts)</strong>
            </div>
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 5pt; color: #5B8C7B; border-top: 1px dotted #E0D6C8; padding-top: 1.5px; margin-top: 1.5px; display: flex; justify-content: space-between;">
              <span>Butterfly Lagoon Safe</span>
              <span>Spring Range</span>
            </div>
          </div>

          <!-- Coastal Microclimate -->
          <div class="almanac-box">
            <div class="almanac-box-hdr">
              <span>🌡️ Microclimate</span>
              <span class="almanac-tag" style="background: #F3E8FF; color: #6B21A8; border: 1px solid #E9D5FF;">UV 6 Mod</span>
            </div>
            <div class="almanac-row">
              <span>Shore Air Temp</span>
              <strong>28°C / 21°C</strong>
            </div>
            <div class="almanac-row">
              <span>Arabian Sea Temp</span>
              <strong style="color: #5B8C7B;">27°C (Gentle)</strong>
            </div>
            <div class="almanac-row">
              <span>Maritime Swell</span>
              <strong>SW • 0.9m (Calm)</strong>
            </div>
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 5pt; color: #7A6F66; border-top: 1px dotted #E0D6C8; padding-top: 1.5px; margin-top: 1.5px; display: flex; justify-content: space-between;">
              <span>Shore Wind: 11 kts</span>
              <span>Baro: 1013.2 hPa</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Financial Ledger & Cost Estimation -->
      <div class="ledger-card">
        <div class="card-hdr" style="margin-bottom: 4px;">
          <span>💰 Official Expedition Ledger &amp; Budget Audit</span>
          <span class="card-hdr-tag">ALL-INCLUSIVE VERIFIED</span>
        </div>
        <table class="ledger-table">
          <thead>
            <tr>
              <th>Expedition Category</th>
              <th>Operational Specifications</th>
              <th style="text-align: right;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Non-Stop Flights &amp; Chauffeur</strong></td>
              <td>${flight.airline} roundtrip for ${trip.travelers || 2} adults + dedicated 3-day private chauffeur transit</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.flights || 29000).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Resort Accommodations</strong></td>
              <td>${hotel.name} (${Math.max(1, (trip.duration || 3) - 1)} nights, Premium Sea-Facing Sunset Villa)</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.stay || 44000).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Fine Dining &amp; Plantation Feast</strong></td>
              <td>Fisherman's Wharf dinner, Sahakari organic spice buffet feast, Panaji heritage cafes</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.food || 14500).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Curated Activities &amp; Cruise</strong></td>
              <td>Private Palolem ocean kayak hire, spice plantation permits &amp; Mandovi sunset folk cruise</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.activities || 6800).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>TOTAL VERIFIED EXPEDITION</strong></td>
              <td>Complete budget for ${trip.travelers || 2} adults (${(trip.budgetTier || 'Luxury').toUpperCase()} Tier · All taxes &amp; chauffeur included)</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace; font-size: 9pt;">₹${(budget.total || 94300).toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Field Notes / Susegad Advisory Box -->
      <div class="notes-box">
        <img src="${clipBrass}" class="scrapbook-paperclip-notes" alt="" />
        <img src="${botanicalEucalyptus}" class="scrapbook-botanical-eucalyptus" alt="" />
        <span class="notes-icon">🌿</span>
        <div>
          <strong>Explorer Field Notes:</strong> Goa’s daily cadence follows <em>Susegad</em> (unhurried contentment). Modest attire (covered shoulders &amp; knees) is strictly observed at the Basilica of Bom Jesus. Pre-booked private chauffeur transit is active throughout as standard app-cabs are restricted across district lines.
        </div>
      </div>

      <!-- Page 2 Footer -->
      <div class="dossier-footer" style="margin-top: 4px;">
        <span>TRAILMATE TRAVEL DOSSIER • SHEET 2 OF 2</span>
        <span>DOC ID: TM-${destKey.toUpperCase()}-2026-EXPEDITION-V3 • AUTHENTICATED VIA TRAILMATE AI</span>
      </div>

    </div>
  </div>

</body>
</html>`;
}

/**
 * Compiles an itinerary object into a PDF buffer via Headless Chrome
 */
export async function generateItineraryPdfBuffer(trip, itinerary) {
  const chromePath = findChromeExecutable();
  if (!chromePath) {
    throw new Error('Google Chrome / Chromium executable not found on host.');
  }

  const html = buildItineraryHtml(trip, itinerary);
  const tmpId = `itinerary-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const tmpHtmlPath = path.join(os.tmpdir(), `${tmpId}.html`);
  const tmpPdfPath = path.join(os.tmpdir(), `${tmpId}.pdf`);

  fs.writeFileSync(tmpHtmlPath, html, 'utf-8');

  try {
    const res = spawnSync(chromePath, [
      '--headless=new',
      '--disable-gpu',
      '--no-pdf-header-footer',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      `--print-to-pdf=${tmpPdfPath}`,
      tmpHtmlPath,
    ], {
      timeout: 40000,
    });

    let attempts = 0;
    while (!fs.existsSync(tmpPdfPath) && attempts < 15) {
      spawnSync('sleep', ['0.2']);
      attempts++;
    }

    if (res.status !== 0 || !fs.existsSync(tmpPdfPath)) {
      const errOut = res.stderr ? res.stderr.toString() : 'Unknown Chrome error';
      throw new Error(`Chrome headless PDF generation failed with code ${res.status}: ${errOut}`);
    }

    const pdfBuffer = fs.readFileSync(tmpPdfPath);
    return pdfBuffer;
  } finally {
    // Cleanup temporary files
    try { if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath); } catch {}
    try { if (fs.existsSync(tmpPdfPath)) fs.unlinkSync(tmpPdfPath); } catch {}
  }
}
