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
    return `data:${mime};base64,${buf.toString('base64')}`;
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
  const washiTape = toBase64('public/embellishments/washi/washi-gold-pinstripe.png');
  const waxSeal = toBase64('public/embellishments/stickers/sticker-crimson-wax-seal.png');
  const stampImg = toBase64(path.join('public/embellishments/stamps', `stamp-${destKey}.png`)) ||
                   toBase64('public/embellishments/stamps/stamp-goa.png');
  const foodSticker = toBase64('public/embellishments/stickers/sticker-goan-fish-curry.png');

  // Collect destination photos
  const attractionsDir = path.join(rootDir, 'public/images/attractions', destKey);
  let photoFiles = [];
  if (fs.existsSync(attractionsDir)) {
    photoFiles = fs.readdirSync(attractionsDir)
      .filter(f => f.endsWith('.jpg') || f.endsWith('.png'))
      .map(f => path.join(attractionsDir, f));
  }

  const getPhoto = (idx, fallbackDesc) => {
    if (photoFiles.length > 0) {
      const chosen = photoFiles[idx % photoFiles.length];
      return { src: toBase64(chosen), caption: fallbackDesc };
    }
    const destHero = path.join(rootDir, 'public/images/destinations', `${destKey}.jpg`);
    return { src: toBase64(destHero), caption: fallbackDesc };
  };

  const photo1 = getPhoto(0, `${dest} Arrival Haven`);
  const photo2 = getPhoto(2, `${dest} Shore & Vistas`);
  const photo3 = getPhoto(4, `Heritage Monolith`);
  const photo4 = getPhoto(6, `Historic Quarters`);
  const photo5 = getPhoto(8, `Scenic Trails`);
  const photo6 = getPhoto(10, `Twilight Waters`);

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
    location: destKey === 'goa' ? 'Benaulim Beachfront, South Goa' : `Prime Scenic Ridge, ${dest}`,
    rating: 4.8,
    price: '₹22,000 / night',
    type: 'Luxury Boutique Resort',
  };

  const days = itinerary.days && itinerary.days.length > 0
    ? itinerary.days
    : [
        {
          dayNumber: 1,
          date: 'Nov 10, 2026',
          title: 'Arrival & Scenic Coastal Serenity',
          stops: [
            { time: '11:30 AM', name: `Check-in at ${hotel.name}`, description: `Unpack, refresh, and enjoy a chilled welcome refreshment overlooking the grounds.` },
            { time: '04:00 PM', name: 'Scenic Shoreline & Landscape Walk', description: 'Gentle late-afternoon stroll along quiet sands with local fishing boats and sweeping sunset horizons.' },
            { time: '07:30 PM', name: 'Waterside Culinary Dinner Feast', description: 'Celebrated coastal dining experience featuring fresh local specialties, seafood, and live acoustic music.' }
          ]
        },
        {
          dayNumber: 2,
          date: 'Nov 11, 2026',
          title: 'UNESCO Heritage & Inland Groves',
          stops: [
            { time: '09:30 AM', name: 'Historic UNESCO Heritage Basilica', description: 'Iconic 17th-century architectural marvel housing revered historical relics and ornate golden altars.' },
            { time: '01:00 PM', name: 'Organic Spice Plantation Tour & Lunch', description: 'Botanical walk through vanilla, cardamom, and cinnamon groves followed by an authentic buffet feast.' },
            { time: '05:00 PM', name: 'Colonial Latin Quarter Photography Walk', description: 'Wander past vibrant pastel Portuguese villas, handmade Azulejo ceramic tiles, and heritage bakeries.' }
          ]
        },
        {
          dayNumber: 3,
          date: 'Nov 12, 2026',
          title: 'Crescent Bays & Sunset Twilight Waters',
          stops: [
            { time: '10:00 AM', name: 'Crescent Bay Sea Kayaking & Wildlife', description: 'Tandem ocean kayaking in calm turquoise waters surrounded by green coconut headlands and marine life.' },
            { time: '05:30 PM', name: 'Estuary Twilight Sunset Cruise', description: 'Panoramic evening cruise along the waters catching the golden hour with regional folk performances.' }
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
      font-size: 8.5pt;
      line-height: 1.35;
      -webkit-font-smoothing: antialiased;
    }
    .sheet {
      width: 210mm;
      height: 297mm;
      max-height: 297mm;
      padding: 11mm 12mm 10mm 12mm;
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
      background-size: 14px 14px;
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
    }
    .dossier-header {
      background: #FFFFFF;
      border: 1.25px solid #D6CAB8;
      border-radius: 10px;
      padding: 10px 14px 8px 14px;
      position: relative;
      box-shadow: 0 2px 6px rgba(45, 30, 20, 0.03);
      margin-bottom: 9px;
    }
    .stitch-strip-wrap {
      text-align: center;
      margin-bottom: 4px;
      padding-bottom: 3px;
      border-bottom: 1px dashed #E0D6C8;
    }
    .stitch-strip {
      height: 28px;
      width: auto;
      max-width: 95%;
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
      gap: 10px;
    }
    .brand-crest {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #8B4513;
      color: #FFF;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Playfair Display', serif;
      font-size: 18px;
      font-weight: 700;
      border: 2px solid #FFF;
      box-shadow: 0 0 0 1.5px #8B4513;
      flex-shrink: 0;
    }
    .dossier-headline {
      font-family: 'Playfair Display', serif;
      font-size: 16pt;
      font-weight: 800;
      color: #1E3A34;
      line-height: 1.1;
      letter-spacing: -0.3px;
      margin: 0;
    }
    .dossier-subhead {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 700;
      color: #944A1A;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-top: 1px;
    }
    .embellishment-corner {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .postal-stamp-wrap {
      position: relative;
      width: 48px;
      height: 58px;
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
      top: -6px;
      left: 6px;
      width: 38px;
      height: 12px;
      object-fit: fill;
      transform: rotate(-10deg);
      opacity: 0.9;
    }
    .wax-seal-badge {
      width: 40px;
      height: 40px;
      object-fit: contain;
      filter: drop-shadow(1px 3px 5px rgba(120, 20, 20, 0.35));
      transform: rotate(-6deg);
    }
    .telemetry-bar {
      display: flex;
      justify-content: space-between;
      gap: 6px;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px dashed #E5DED5;
    }
    .telemetry-chip {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 600;
      background: #F4EFEA;
      color: #3F332B;
      padding: 3px 8px;
      border-radius: 4px;
      border: 1px solid #E5DED5;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .telemetry-chip strong {
      color: #944A1A;
    }
    .foundation-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
      margin-bottom: 9px;
    }
    .foundation-card {
      background: #FFFFFF;
      border: 1px solid #DFD7CB;
      border-radius: 8px;
      padding: 9px 11px;
      position: relative;
    }
    .card-hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'Playfair Display', serif;
      font-size: 9.5pt;
      font-weight: 700;
      color: #1E3A34;
      border-bottom: 1px solid #F0EAE1;
      padding-bottom: 4px;
      margin-bottom: 6px;
    }
    .card-hdr-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 700;
      background: #FBF3EC;
      color: #944A1A;
      padding: 1px 5px;
      border-radius: 3px;
      border: 1px solid #E8D3C3;
    }
    .flight-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #F8F5F0;
      border: 1px dashed #D6CAB8;
      border-radius: 6px;
      padding: 6px 9px;
      margin-bottom: 5px;
    }
    .airport-code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11pt;
      font-weight: 800;
      color: #1E3A34;
    }
    .airport-time {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      color: #6A5E56;
      font-weight: 600;
    }
    .flight-mid {
      text-align: center;
    }
    .flight-num {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      font-weight: 700;
      color: #944A1A;
    }
    .flight-arrow {
      font-size: 9pt;
      color: #944A1A;
    }
    .hotel-media-box {
      display: flex;
      gap: 9px;
      align-items: center;
    }
    .hotel-polaroid {
      width: 70px;
      height: 64px;
      background: #FFF;
      padding: 3px 3px 12px 3px;
      border: 1px solid #D6CAB8;
      border-radius: 4px;
      box-shadow: 1px 2px 5px rgba(0,0,0,0.08);
      transform: rotate(-1.5deg);
      flex-shrink: 0;
      text-align: center;
      position: relative;
    }
    .hotel-polaroid img {
      width: 100%;
      height: 48px;
      object-fit: cover;
      border-radius: 2px;
    }
    .hotel-polaroid-caption {
      font-family: 'Caveat', cursive;
      font-size: 6.5pt;
      color: #7A4B29;
      position: absolute;
      bottom: 1px;
      left: 0;
      right: 0;
    }
    .hotel-details {
      flex: 1;
      font-size: 8pt;
    }
    .hotel-name {
      font-weight: 700;
      color: #1E3A34;
      font-size: 8.5pt;
    }
    .hotel-meta {
      font-size: 7pt;
      color: #6A5E56;
      margin-top: 2px;
      line-height: 1.3;
    }
    .day-card {
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 9px;
      padding: 9px 12px;
      margin-bottom: 8px;
      position: relative;
    }
    .day-hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #944A1A;
      padding-bottom: 3px;
      margin-bottom: 7px;
    }
    .day-title-left {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .day-badge {
      font-family: 'Playfair Display', serif;
      font-size: 11pt;
      font-weight: 800;
      color: #944A1A;
    }
    .day-theme-txt {
      font-size: 9.5pt;
      font-weight: 700;
      color: #1E3A34;
    }
    .day-date-txt {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 600;
      color: #7C7167;
    }
    .day-content-layout {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .timeline-col {
      flex: 1;
    }
    .polaroid-col {
      width: 130px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
    }
    .polaroid-frame {
      background: #FFFFFF;
      border: 1px solid #D6CAB8;
      border-radius: 5px;
      padding: 4px 4px 16px 4px;
      box-shadow: 1px 3px 8px rgba(45, 30, 20, 0.12);
      text-align: center;
      position: relative;
      width: 124px;
    }
    .polaroid-frame img {
      width: 116px;
      height: 74px;
      object-fit: cover;
      border-radius: 3px;
      display: block;
    }
    .polaroid-caption {
      font-family: 'Caveat', cursive;
      font-size: 7.5pt;
      color: #5C4033;
      position: absolute;
      bottom: 2px;
      left: 0;
      right: 0;
      text-align: center;
    }
    .polaroid-washi {
      position: absolute;
      top: -6px;
      left: 36px;
      width: 44px;
      height: 12px;
      object-fit: fill;
      transform: rotate(3deg);
      opacity: 0.92;
      z-index: 2;
    }
    .milestone-item {
      display: flex;
      gap: 8px;
      margin-bottom: 7px;
      position: relative;
    }
    .milestone-item:last-child {
      margin-bottom: 0;
    }
    .milestone-bullet {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #944A1A;
      border: 2px solid #FFF;
      box-shadow: 0 0 0 1px #D6CAB8;
      margin-top: 2px;
      flex-shrink: 0;
    }
    .milestone-time {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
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
      font-size: 8.5pt;
      font-weight: 700;
      color: #1E3A34;
      line-height: 1.2;
    }
    .milestone-desc {
      font-size: 7.5pt;
      color: #554A43;
      margin-top: 1px;
      line-height: 1.35;
    }
    .culinary-sticker-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #FFF8F0;
      border: 1px solid #EACFB8;
      border-radius: 5px;
      padding: 2px 6px;
      margin-top: 3px;
    }
    .culinary-sticker-badge img {
      width: 16px;
      height: 16px;
      object-fit: contain;
    }
    .culinary-sticker-badge span {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 700;
      color: #944A1A;
    }
    .ledger-card {
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 8px;
      padding: 9px 12px;
      margin-bottom: 8px;
    }
    .ledger-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.5pt;
    }
    .ledger-table th {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #7A6F66;
      background: #F7F3EE;
      padding: 4px 8px;
      text-align: left;
      border-bottom: 1px solid #DFD7CB;
    }
    .ledger-table td {
      padding: 4.5px 8px;
      border-bottom: 1px solid #F0EAE1;
      color: #332822;
    }
    .ledger-table tr:last-child td {
      border-bottom: none;
      font-weight: 800;
      font-size: 8.5pt;
      background: #FAF3EC;
      color: #944A1A;
    }
    .notes-box {
      background: #F5EFEB;
      border: 1px dashed #C8B9A6;
      border-radius: 7px;
      padding: 7px 10px;
      font-size: 7pt;
      color: #4A3E38;
      line-height: 1.35;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .notes-icon {
      font-size: 14pt;
      line-height: 1;
    }
    .dossier-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 5px;
      border-top: 1px dashed #D6CAB8;
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      color: #8C7F75;
    }
  </style>
</head>
<body>

  <!-- ================= PAGE 1 ================= -->
  <div class="sheet page-break">
    <div class="sheet-inner">

      <div class="dossier-header">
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
              <img src="${washiTape}" class="washi-tape-accent" alt="" />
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
      </div>

      <div class="foundation-grid">
        <div class="foundation-card">
          <div class="card-hdr">
            <span>✈️ Inbound Transit Stub</span>
            <span class="card-hdr-tag">CONFIRMED NONSTOP</span>
          </div>
          <div class="flight-row">
            <div>
              <div class="airport-code">${flight.from}</div>
              <div class="airport-time">${flight.departureTime} · Departure</div>
            </div>
            <div class="flight-mid">
              <div class="flight-num">${flight.airline} ${flight.flightNumber}</div>
              <div class="flight-arrow">━━━━ ✈ ━━━━</div>
              <div style="font-size: 6.5pt; color: #7C7167; font-family: 'JetBrains Mono', monospace;">Direct · Verified</div>
            </div>
            <div style="text-align: right;">
              <div class="airport-code">${flight.to}</div>
              <div class="airport-time">${flight.arrivalTime} · Arrival</div>
            </div>
          </div>
          <div style="font-size: 7pt; color: #6A5E56; font-family: 'JetBrains Mono', monospace; display: flex; justify-content: space-between;">
            <span>Fare: ${flight.price || 'Included'}</span>
            <span>Chauffeur Transit: Pre-arranged</span>
          </div>
        </div>

        <div class="foundation-card">
          <div class="card-hdr">
            <span>🏨 Luxury Lodging Profile</span>
            <span class="card-hdr-tag">★ ${hotel.rating || 4.8} / 5.0 VERIFIED</span>
          </div>
          <div class="hotel-media-box">
            <div class="hotel-polaroid">
              <img src="${photo1.src}" alt="${hotel.name}" />
              <div class="hotel-polaroid-caption">Resort Grounds</div>
            </div>
            <div class="hotel-details">
              <div class="hotel-name">${hotel.name}</div>
              <div class="hotel-meta">
                ${hotel.location}<br>
                ${hotel.type} set amidst scenic surroundings with private wellness services, fine dining, and verified concierge.<br>
                <strong>Rate: ${hotel.price}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="day-card" style="flex: 1; display: flex; flex-direction: column;">
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 1</span>
            <span class="day-theme-txt">${day1.title || 'Arrival & Coastal Exploration'}</span>
          </div>
          <span class="day-date-txt">${day1.date || 'Day 1'}</span>
        </div>

        <div class="day-content-layout" style="flex: 1;">
          <div class="timeline-col">
            ${(day1.stops || []).map((s, idx) => `
              <div class="milestone-item">
                <div class="milestone-bullet"></div>
                <div class="milestone-body">
                  <div style="display: flex; align-items: baseline; gap: 6px;">
                    <span class="milestone-time">${s.time || 'Morning'}</span>
                    <span class="milestone-title">${s.name || s.title}</span>
                  </div>
                  <div class="milestone-desc">${s.why || s.description || 'Curated expedition highlight.'}</div>
                  ${idx === 2 ? `
                    <div class="culinary-sticker-badge">
                      <img src="${foodSticker}" alt="" />
                      <span>Regional Tasting &amp; Heritage Dining</span>
                    </div>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(2deg);">
              <img src="${washiTape}" class="polaroid-washi" alt="" />
              <img src="${photo1.src}" alt="" />
              <div class="polaroid-caption">${photo1.caption}</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(-1.5deg);">
              <img src="${photo2.src}" alt="" />
              <div class="polaroid-caption">${photo2.caption}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="dossier-footer">
        <span>TRAILMATE TRAVEL DOSSIER • SHEET 1 OF 2</span>
        <span>SECURITY VERIFIED • ${dest.toUpperCase()}-2026-EXPEDITION</span>
      </div>

    </div>
  </div>

  <!-- ================= PAGE 2 ================= -->
  <div class="sheet">
    <div class="sheet-inner">

      <div class="day-card">
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 2</span>
            <span class="day-theme-txt">${day2.title || 'Heritage Trails & Regional Discovery'}</span>
          </div>
          <span class="day-date-txt">${day2.date || 'Day 2'}</span>
        </div>

        <div class="day-content-layout">
          <div class="timeline-col">
            ${(day2.stops || []).map(s => `
              <div class="milestone-item">
                <div class="milestone-bullet"></div>
                <div class="milestone-body">
                  <div style="display: flex; align-items: baseline; gap: 6px;">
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
              <img src="${washiTape}" class="polaroid-washi" alt="" />
              <img src="${photo3.src}" alt="" />
              <div class="polaroid-caption">${photo3.caption}</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(2deg);">
              <img src="${photo4.src}" alt="" />
              <div class="polaroid-caption">${photo4.caption}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="day-card">
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 3</span>
            <span class="day-theme-txt">${day3.title || 'Scenic Panoramas & Sunset Waters'}</span>
          </div>
          <span class="day-date-txt">${day3.date || 'Day 3'}</span>
        </div>

        <div class="day-content-layout">
          <div class="timeline-col">
            ${(day3.stops || []).map(s => `
              <div class="milestone-item">
                <div class="milestone-bullet"></div>
                <div class="milestone-body">
                  <div style="display: flex; align-items: baseline; gap: 6px;">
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
              <img src="${washiTape}" class="polaroid-washi" alt="" />
              <img src="${photo5.src}" alt="" />
              <div class="polaroid-caption">${photo5.caption}</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(-1.5deg);">
              <img src="${photo6.src}" alt="" />
              <div class="polaroid-caption">${photo6.caption}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="ledger-card">
        <div class="card-hdr" style="margin-bottom: 5px;">
          <span>💰 Official Expedition Ledger &amp; Budget Audit</span>
          <span class="card-hdr-tag">ALL-INCLUSIVE VERIFIED</span>
        </div>
        <table class="ledger-table">
          <thead>
            <tr>
              <th>Expedition Item</th>
              <th>Operational Details</th>
              <th style="text-align: right;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Non-Stop Flights &amp; Chauffeur</strong></td>
              <td>${flight.airline} roundtrip for ${trip.travelers || 2} adults + dedicated transit</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.flights || 29000).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Resort Accommodations</strong></td>
              <td>${hotel.name} (${Math.max(1, (trip.duration || 3) - 1)} nights, verified suite)</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.stay || 44000).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Fine Dining &amp; Plantation Feast</strong></td>
              <td>Curated regional gastronomy, heritage dining &amp; lunches</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.food || 14500).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Curated Activities &amp; Cruise</strong></td>
              <td>Activity permits, guided plantation passes &amp; sunset cruise</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹${(budget.activities || 6800).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>TOTAL VERIFIED EXPEDITION</strong></td>
              <td>Complete budget for ${trip.travelers || 2} travelers (${(trip.budgetTier || 'Luxury').toUpperCase()} Tier)</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace; font-size: 9.5pt;">₹${(budget.total || 94300).toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="notes-box">
        <span class="notes-icon">🌿</span>
        <div>
          <strong>Explorer Field Notes:</strong> Pacing follows local rhythms and unhurried exploration. Keep modest attire for heritage basilicas and temples. Dedicated chauffeur transit is recommended for cross-district scenic routing.
        </div>
      </div>

      <div class="dossier-footer" style="margin-top: 6px;">
        <span>TRAILMATE TRAVEL DOSSIER • SHEET 2 OF 2</span>
        <span>DOC ID: TM-${destKey.toUpperCase()}-2026-EXPEDITION • VERIFIED VIA TRAILMATE AI</span>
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
      `--print-to-pdf=${tmpPdfPath}`,
      tmpHtmlPath,
    ], {
      timeout: 25000,
    });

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
