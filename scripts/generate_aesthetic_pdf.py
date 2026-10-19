#!/usr/bin/env python3
"""
scripts/generate_aesthetic_pdf.py
Generates a 2-page editorial, archival travel dossier PDF for the Goa Expedition Itinerary
incorporating the Stitch Heritage Design System, authentic local photography,
vintage stamps, washi tape, wax seals, and Polaroid frames.
"""

import os
import base64
import subprocess

def b64(rel_path):
    abs_path = os.path.join('/Users/pratyushraj/Desktop/Projects/travel app', rel_path)
    with open(abs_path, 'rb') as f:
        data = f.read()
    ext = rel_path.split('.')[-1].lower()
    mime = 'image/png' if ext == 'png' else 'image/jpeg'
    return f'data:{mime};base64,{base64.b64encode(data).decode()}'

print("Loading local assets...")
assets = {
    'stitch_header': b64('public/images/headers/stitch_header_coastal.png'),
    'bom_jesus': b64('public/images/attractions/goa/basilica-bom-jesus-1.jpg'),
    'spice_farm': b64('public/images/attractions/goa/sahakari-spice-plantation-1.jpg'),
    'fontainhas': b64('public/images/attractions/goa/fontainhas-1.jpg'),
    'palolem': b64('public/images/attractions/goa/palolem-beach-1.jpg'),
    'reis_magos': b64('public/images/attractions/goa/reis-magos-1.jpg'),
    'stamp_goa': b64('public/embellishments/stamps/stamp-goa.png'),
    'wax_seal': b64('public/embellishments/stickers/sticker-crimson-wax-seal.png'),
    'fish_curry': b64('public/embellishments/stickers/sticker-goan-fish-curry.png'),
    'washi_tape': b64('public/embellishments/washi/washi-gold-pinstripe.png'),
    'resort_img': b64('public/images/destinations/goa.jpg'),
}

html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Goa Expedition Plan — Trailmate Verified Travel Dossier</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=JetBrains+Mono:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {{
      size: A4 portrait;
      margin: 0;
    }}

    * {{
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }}

    html, body {{
      margin: 0;
      padding: 0;
      background: #FAF7F2;
      color: #211A16;
      font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      font-size: 8.5pt;
      line-height: 1.35;
      -webkit-font-smoothing: antialiased;
    }}

    .sheet {{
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
    }}

    .page-break {{
      page-break-after: always;
    }}

    /* Paper Texture Overlay */
    .sheet::before {{
      content: '';
      position: absolute;
      inset: 0;
      background-image: radial-gradient(#d8ccbe 0.65px, transparent 0.65px);
      background-size: 14px 14px;
      opacity: 0.35;
      pointer-events: none;
      z-index: 0;
    }}

    .sheet-inner {{
      position: relative;
      z-index: 1;
      height: 100%;
      display: flex;
      flex-direction: column;
    }}

    /* Top Archival Header */
    .dossier-header {{
      background: #FFFFFF;
      border: 1.25px solid #D6CAB8;
      border-radius: 10px;
      padding: 10px 14px 8px 14px;
      position: relative;
      box-shadow: 0 2px 6px rgba(45, 30, 20, 0.03);
      margin-bottom: 9px;
    }}

    .stitch-strip-wrap {{
      text-align: center;
      margin-bottom: 4px;
      padding-bottom: 3px;
      border-bottom: 1px dashed #E0D6C8;
    }}

    .stitch-strip {{
      height: 28px;
      width: auto;
      max-width: 95%;
      object-fit: contain;
      filter: drop-shadow(0 1px 2px rgba(20,24,23,0.06));
    }}

    .header-main-row {{
      display: flex;
      justify-content: space-between;
      align-items: center;
    }}

    .header-title-box {{
      display: flex;
      align-items: center;
      gap: 10px;
    }}

    .brand-crest {{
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
    }}

    .dossier-headline {{
      font-family: 'Playfair Display', serif;
      font-size: 16pt;
      font-weight: 800;
      color: #1E3A34;
      line-height: 1.1;
      letter-spacing: -0.3px;
      margin: 0;
    }}

    .dossier-subhead {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 700;
      color: #944A1A;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-top: 1px;
    }}

    /* Embellishments Cluster */
    .embellishment-corner {{
      display: flex;
      align-items: center;
      gap: 12px;
    }}

    .postal-stamp-wrap {{
      position: relative;
      width: 48px;
      height: 58px;
      filter: drop-shadow(1px 2px 4px rgba(45,30,20,0.18));
      transform: rotate(3deg);
    }}

    .postal-stamp-img {{
      width: 100%;
      height: 100%;
      object-fit: contain;
    }}

    .washi-tape-accent {{
      position: absolute;
      top: -6px;
      left: 6px;
      width: 38px;
      height: 12px;
      object-fit: fill;
      transform: rotate(-10deg);
      opacity: 0.9;
    }}

    .wax-seal-badge {{
      width: 40px;
      height: 40px;
      object-fit: contain;
      filter: drop-shadow(1px 3px 5px rgba(120, 20, 20, 0.35));
      transform: rotate(-6deg);
    }}

    /* Telemetry Ribbon */
    .telemetry-bar {{
      display: flex;
      justify-content: space-between;
      gap: 6px;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px dashed #E5DED5;
    }}

    .telemetry-chip {{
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
    }}

    .telemetry-chip strong {{
      color: #944A1A;
    }}

    /* Split Foundation Cards (Flight & Hotel) */
    .foundation-grid {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
      margin-bottom: 9px;
    }}

    .foundation-card {{
      background: #FFFFFF;
      border: 1px solid #DFD7CB;
      border-radius: 8px;
      padding: 9px 11px;
      position: relative;
    }}

    .card-hdr {{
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
    }}

    .card-hdr-tag {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 700;
      background: #FBF3EC;
      color: #944A1A;
      padding: 1px 5px;
      border-radius: 3px;
      border: 1px solid #E8D3C3;
    }}

    .flight-row {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #F8F5F0;
      border: 1px dashed #D6CAB8;
      border-radius: 6px;
      padding: 6px 9px;
      margin-bottom: 5px;
    }}

    .airport-code {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 11pt;
      font-weight: 800;
      color: #1E3A34;
    }}

    .airport-time {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      color: #6A5E56;
      font-weight: 600;
    }}

    .flight-mid {{
      text-align: center;
    }}

    .flight-num {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      font-weight: 700;
      color: #944A1A;
    }}

    .flight-arrow {{
      font-size: 9pt;
      color: #944A1A;
    }}

    /* Hotel Split with Photo */
    .hotel-media-box {{
      display: flex;
      gap: 9px;
      align-items: center;
    }}

    .hotel-polaroid {{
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
    }}

    .hotel-polaroid img {{
      width: 100%;
      height: 48px;
      object-fit: cover;
      border-radius: 2px;
    }}

    .hotel-polaroid-caption {{
      font-family: 'Caveat', cursive;
      font-size: 6.5pt;
      color: #7A4B29;
      position: absolute;
      bottom: 1px;
      left: 0;
      right: 0;
    }}

    .hotel-details {{
      flex: 1;
      font-size: 8pt;
    }}

    .hotel-name {{
      font-weight: 700;
      color: #1E3A34;
      font-size: 8.5pt;
    }}

    .hotel-meta {{
      font-size: 7pt;
      color: #6A5E56;
      margin-top: 2px;
      line-height: 1.3;
    }}

    /* Day Blocks */
    .day-card {{
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 9px;
      padding: 9px 12px;
      margin-bottom: 8px;
      position: relative;
    }}

    .day-hdr {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #944A1A;
      padding-bottom: 3px;
      margin-bottom: 7px;
    }}

    .day-title-left {{
      display: flex;
      align-items: baseline;
      gap: 6px;
    }}

    .day-badge {{
      font-family: 'Playfair Display', serif;
      font-size: 11pt;
      font-weight: 800;
      color: #944A1A;
    }}

    .day-theme-txt {{
      font-size: 9.5pt;
      font-weight: 700;
      color: #1E3A34;
    }}

    .day-date-txt {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 600;
      color: #7C7167;
    }}

    /* Timeline Milestones with Photos */
    .day-content-layout {{
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }}

    .timeline-col {{
      flex: 1;
    }}

    .polaroid-col {{
      width: 130px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
    }}

    /* Vintage Polaroid Frame */
    .polaroid-frame {{
      background: #FFFFFF;
      border: 1px solid #D6CAB8;
      border-radius: 5px;
      padding: 4px 4px 16px 4px;
      box-shadow: 1px 3px 8px rgba(45, 30, 20, 0.12);
      text-align: center;
      position: relative;
      width: 124px;
    }}

    .polaroid-frame img {{
      width: 116px;
      height: 74px;
      object-fit: cover;
      border-radius: 3px;
      display: block;
    }}

    .polaroid-caption {{
      font-family: 'Caveat', cursive;
      font-size: 7.5pt;
      color: #5C4033;
      position: absolute;
      bottom: 2px;
      left: 0;
      right: 0;
      text-align: center;
    }}

    .polaroid-washi {{
      position: absolute;
      top: -6px;
      left: 36px;
      width: 44px;
      height: 12px;
      object-fit: fill;
      transform: rotate(3deg);
      opacity: 0.92;
      z-index: 2;
    }}

    /* Timeline Items */
    .milestone-item {{
      display: flex;
      gap: 8px;
      margin-bottom: 7px;
      position: relative;
    }}

    .milestone-item:last-child {{
      margin-bottom: 0;
    }}

    .milestone-bullet {{
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #944A1A;
      border: 2px solid #FFF;
      box-shadow: 0 0 0 1px #D6CAB8;
      margin-top: 2px;
      flex-shrink: 0;
    }}

    .milestone-time {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 7pt;
      font-weight: 700;
      color: #944A1A;
      background: #FDF4ED;
      padding: 1px 4px;
      border-radius: 3px;
      align-self: flex-start;
      white-space: nowrap;
    }}

    .milestone-body {{
      flex: 1;
    }}

    .milestone-title {{
      font-size: 8.5pt;
      font-weight: 700;
      color: #1E3A34;
      line-height: 1.2;
    }}

    .milestone-desc {{
      font-size: 7.5pt;
      color: #554A43;
      margin-top: 1px;
      line-height: 1.35;
    }}

    /* Culinary Sticker Accent */
    .culinary-sticker-badge {{
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #FFF8F0;
      border: 1px solid #EACFB8;
      border-radius: 5px;
      padding: 2px 6px;
      margin-top: 3px;
    }}

    .culinary-sticker-badge img {{
      width: 16px;
      height: 16px;
      object-fit: contain;
    }}

    .culinary-sticker-badge span {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      font-weight: 700;
      color: #944A1A;
    }}

    /* Budget Ledger Section */
    .ledger-card {{
      background: #FFFFFF;
      border: 1.25px solid #DFD7CB;
      border-radius: 8px;
      padding: 9px 12px;
      margin-bottom: 8px;
    }}

    .ledger-table {{
      width: 100%;
      border-collapse: collapse;
      font-size: 7.5pt;
    }}

    .ledger-table th {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #7A6F66;
      background: #F7F3EE;
      padding: 4px 8px;
      text-align: left;
      border-bottom: 1px solid #DFD7CB;
    }}

    .ledger-table td {{
      padding: 4.5px 8px;
      border-bottom: 1px solid #F0EAE1;
      color: #332822;
    }}

    .ledger-table tr:last-child td {{
      border-bottom: none;
      font-weight: 800;
      font-size: 8.5pt;
      background: #FAF3EC;
      color: #944A1A;
    }}

    /* Field Notes / Susegad Tip Box */
    .notes-box {{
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
    }}

    .notes-icon {{
      font-size: 14pt;
      line-height: 1;
    }}

    /* Document Authentication Footer */
    .dossier-footer {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 5px;
      border-top: 1px dashed #D6CAB8;
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.5pt;
      color: #8C7F75;
    }}
  </style>
</head>
<body>

  <!-- ================= PAGE 1 ================= -->
  <div class="sheet page-break">
    <div class="sheet-inner">

      <!-- Header with Stitch Panoramic Artwork -->
      <div class="dossier-header">
        <div class="stitch-strip-wrap">
          <img src="{assets['stitch_header']}" class="stitch-strip" alt="Coastal Field Journal Engraving" />
        </div>

        <div class="header-main-row">
          <div class="header-title-box">
            <div class="brand-crest">T</div>
            <div>
              <h1 class="dossier-headline">Goa Expedition Dossier</h1>
              <div class="dossier-subhead">Trailmate • AI Verified Travel Companion • Autumn 2026</div>
            </div>
          </div>

          <div class="embellishment-corner">
            <!-- Vintage Goa Postage Stamp -->
            <div class="postal-stamp-wrap">
              <img src="{assets['washi_tape']}" class="washi-tape-accent" alt="" />
              <img src="{assets['stamp_goa']}" class="postal-stamp-img" alt="Goa Vintage Stamp" />
            </div>
            <!-- Crimson Wax Seal -->
            <img src="{assets['wax_seal']}" class="wax-seal-badge" alt="Verified Seal" />
          </div>
        </div>

        <!-- Telemetry Ribbon -->
        <div class="telemetry-bar">
          <div class="telemetry-chip">📅 <strong>3 Days / 2 Nights</strong></div>
          <div class="telemetry-chip">👥 <strong>2 Travelers</strong></div>
          <div class="telemetry-chip">💰 Tier: <strong>Luxury Beachfront</strong></div>
          <div class="telemetry-chip">🗓 <strong>Nov 10 – Nov 12, 2026</strong></div>
          <div class="telemetry-chip">📍 <strong>DEL ➔ GOI Nonstop</strong></div>
        </div>
      </div>

      <!-- Foundation: Flight Stub & Resort Spotlight -->
      <div class="foundation-grid">
        <!-- Flight Boarding Stub -->
        <div class="foundation-card">
          <div class="card-hdr">
            <span>✈️ Inbound Transit Stub</span>
            <span class="card-hdr-tag">CONFIRMED NONSTOP</span>
          </div>
          <div class="flight-row">
            <div>
              <div class="airport-code">DEL</div>
              <div class="airport-time">08:15 AM · Indira Gandhi T3</div>
            </div>
            <div class="flight-mid">
              <div class="flight-num">IndiGo 6E-2041</div>
              <div class="flight-arrow">━━━━ ✈ ━━━━</div>
              <div style="font-size: 6.5pt; color: #7C7167; font-family: 'JetBrains Mono', monospace;">2h 45m · On-time</div>
            </div>
            <div style="text-align: right;">
              <div class="airport-code">GOI</div>
              <div class="airport-time">11:00 AM · Dabolim Airport</div>
            </div>
          </div>
          <div style="font-size: 7pt; color: #6A5E56; font-family: 'JetBrains Mono', monospace; display: flex; justify-content: space-between;">
            <span>Fare: ₹14,500/pax</span>
            <span>Ground: Private Chauffeur to Resort (45m)</span>
          </div>
        </div>

        <!-- Resort Profile with Photo -->
        <div class="foundation-card">
          <div class="card-hdr">
            <span>🏨 Luxury Lodging Profile</span>
            <span class="card-hdr-tag">★ 4.8 / 5.0 VERIFIED</span>
          </div>
          <div class="hotel-media-box">
            <div class="hotel-polaroid">
              <img src="{assets['resort_img']}" alt="Taj Exotica" />
              <div class="hotel-polaroid-caption">Taj Exotica Villa</div>
            </div>
            <div class="hotel-details">
              <div class="hotel-name">Taj Exotica Resort &amp; Spa</div>
              <div class="hotel-meta">
                Calwaddo, Benaulim, South Goa<br>
                Mediterranean-style luxury oceanfront villa set across 56 manicured acres. Private beach access, Ayurveda spa, and poolside gazebos.<br>
                <strong>Rate: ₹22,000 / night</strong> (2 Nights)
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Day 1 Detailed Timeline with Polaroid Imagery -->
      <div class="day-card" style="flex: 1; display: flex; flex-direction: column;">
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 1</span>
            <span class="day-theme-txt">Arrival &amp; South Goa Coastal Serenity</span>
          </div>
          <span class="day-date-txt">Tuesday, Nov 10, 2026</span>
        </div>

        <div class="day-content-layout" style="flex: 1;">
          <div class="timeline-col">
            <!-- Stop 1 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">11:30 AM – 01:30 PM</span>
                  <span class="milestone-title">Check-in at Taj Exotica Resort &amp; Spa</span>
                </div>
                <div class="milestone-desc">
                  Airport chauffeur transfer along coastal palm roads. Unpack, refresh, and enjoy a chilled coconut water welcome overlooking Benaulim's manicured coconut lawns.
                </div>
              </div>
            </div>

            <!-- Stop 2 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">04:00 PM – 06:00 PM</span>
                  <span class="milestone-title">Benaulim Beach Shoreline Walk</span>
                </div>
                <div class="milestone-desc">
                  Gentle golden-hour stroll along the secluded white-sand sweep of South Goa. Watch traditional wooden outrigger boats resting on the tideline as the sun dips into the Arabian Sea.
                </div>
              </div>
            </div>

            <!-- Stop 3 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">07:30 PM – 09:30 PM</span>
                  <span class="milestone-title">Fisherman's Wharf Waterside Dinner (Cavelossim)</span>
                </div>
                <div class="milestone-desc">
                  Celebrated culinary feast right on the banks of the Sal River. Savor fresh Kingfish peri-peri, butter garlic tiger prawns, and live acoustic music under illuminated thatched gazebos.
                </div>
                <div class="culinary-sticker-badge">
                  <img src="{assets['fish_curry']}" alt="" />
                  <span>Goan Seafood Special: Kingfish Curry &amp; Balchão</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Polaroid Photo Column -->
          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(2deg);">
              <img src="{assets['washi_tape']}" class="polaroid-washi" alt="" />
              <img src="{assets['resort_img']}" alt="Benaulim Coast" />
              <div class="polaroid-caption">Benaulim Golden Hour</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(-1.5deg);">
              <img src="{assets['spice_farm']}" alt="Fisherman's Wharf" />
              <div class="polaroid-caption">Sal River Estuary</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Page 1 Footer -->
      <div class="dossier-footer">
        <span>TRAILMATE TRAVEL DOSSIER • SHEET 1 OF 2</span>
        <span>SECURITY VERIFIED • GOA-2026-EXPEDITION</span>
      </div>

    </div>
  </div>


  <!-- ================= PAGE 2 ================= -->
  <div class="sheet">
    <div class="sheet-inner">

      <!-- Day 2: Old Goa & Spice Groves with Dual Polaroid Imagery -->
      <div class="day-card">
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 2</span>
            <span class="day-theme-txt">Old Goa UNESCO Heritage &amp; Inland Spice Plantations</span>
          </div>
          <span class="day-date-txt">Wednesday, Nov 11, 2026</span>
        </div>

        <div class="day-content-layout">
          <div class="timeline-col">
            <!-- Stop 1 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">09:30 AM – 11:30 AM</span>
                  <span class="milestone-title">Basilica of Bom Jesus (Old Goa)</span>
                </div>
                <div class="milestone-desc">
                  UNESCO World Heritage landmark completed in 1605. Baroque basalt architecture housing the sacred relics of St. Francis Xavier in a silver mausoleum with 17th-century wood carvings.
                </div>
              </div>
            </div>

            <!-- Stop 2 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">01:00 PM – 03:00 PM</span>
                  <span class="milestone-title">Sahakari Spice Farm Guided Tour &amp; Lunch (Ponda)</span>
                </div>
                <div class="milestone-desc">
                  Aromatic walking tour amidst vanilla vines, cardamom pods, cinnamon bark, and betel palms. Concludes with a traditional Saraswat Goan buffet lunch served hot on organic betel-nut plates.
                </div>
              </div>
            </div>

            <!-- Stop 3 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">05:00 PM – 07:00 PM</span>
                  <span class="milestone-title">Fontainhas Latin Quarter Walking Tour (Panaji)</span>
                </div>
                <div class="milestone-desc">
                  Asia's only surviving Portuguese Latin quarter. Wander past pastel yellow, terracotta, and indigo villas, handmade Azulejo ceramic tiles, and century-old bakeries (Confeitaria 31 De Janeiro).
                </div>
              </div>
            </div>
          </div>

          <!-- Polaroid Photos -->
          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(-2deg);">
              <img src="{assets['washi_tape']}" class="polaroid-washi" alt="" />
              <img src="{assets['bom_jesus']}" alt="Basilica of Bom Jesus" />
              <div class="polaroid-caption">Basilica of Bom Jesus (1605)</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(2deg);">
              <img src="{assets['fontainhas']}" alt="Fontainhas Alley" />
              <div class="polaroid-caption">Fontainhas Latin Quarter</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Day 3: Palolem Crescent Bay & Mandovi Sunset Cruise -->
      <div class="day-card">
        <div class="day-hdr">
          <div class="day-title-left">
            <span class="day-badge">Day 3</span>
            <span class="day-theme-txt">Deep South Crescent Bays &amp; Arabian Sea Sunset</span>
          </div>
          <span class="day-date-txt">Thursday, Nov 12, 2026</span>
        </div>

        <div class="day-content-layout">
          <div class="timeline-col">
            <!-- Stop 1 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">10:00 AM – 12:00 PM</span>
                  <span class="milestone-title">Palolem Beach Sea Kayaking &amp; Monkey Island</span>
                </div>
                <div class="milestone-desc">
                  Tandem ocean kayaking in the crystal-clear crescent bay of Palolem. Calm turquoise swells surrounded by emerald headlands; sea eagles and dolphins are frequent morning visitors.
                </div>
              </div>
            </div>

            <!-- Stop 2 -->
            <div class="milestone-item">
              <div class="milestone-bullet"></div>
              <div class="milestone-body">
                <div style="display: flex; align-items: baseline; gap: 6px;">
                  <span class="milestone-time">05:30 PM – 07:30 PM</span>
                  <span class="milestone-title">Mandovi River Sunset Cruise (Panaji Pier)</span>
                </div>
                <div class="milestone-desc">
                  Twilight voyage along the Mandovi estuary. Watch the sunset illuminate historic Reis Magos Fort while enjoying traditional Goan folk performances (Dekhnni, Fugdi, and Corridinho dances).
                </div>
              </div>
            </div>
          </div>

          <!-- Polaroid Photos -->
          <div class="polaroid-col">
            <div class="polaroid-frame" style="transform: rotate(1.5deg);">
              <img src="{assets['washi_tape']}" class="polaroid-washi" alt="" />
              <img src="{assets['palolem']}" alt="Palolem Bay" />
              <div class="polaroid-caption">Palolem Crescent Lagoon</div>
            </div>
            <div class="polaroid-frame" style="transform: rotate(-1.5deg);">
              <img src="{assets['reis_magos']}" alt="Reis Magos Fort" />
              <div class="polaroid-caption">Reis Magos Coastal Fort</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Financial Ledger & Cost Estimation -->
      <div class="ledger-card">
        <div class="card-hdr" style="margin-bottom: 5px;">
          <span>💰 Official Expedition Ledger &amp; Budget Audit</span>
          <span class="card-hdr-tag">ALL-INCLUSIVE LUXURY</span>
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
              <td>IndiGo 6E-2041 roundtrip for 2 adults + dedicated 3-day chauffeur transit</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹29,000</td>
            </tr>
            <tr>
              <td><strong>Resort Accommodations</strong></td>
              <td>Taj Exotica Resort &amp; Spa (2 nights, Premium Mediterranean Garden Villa)</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹44,000</td>
            </tr>
            <tr>
              <td><strong>Fine Dining &amp; Plantation Feast</strong></td>
              <td>Fisherman's Wharf dinner, Sahakari organic spice buffet, Panaji heritage cafes</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹14,500</td>
            </tr>
            <tr>
              <td><strong>Curated Activities &amp; Cruise</strong></td>
              <td>Private Palolem ocean kayaks, spice farm entry &amp; Mandovi sunset folk cruise</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace;">₹6,800</td>
            </tr>
            <tr>
              <td><strong>TOTAL VERIFIED EXPEDITION</strong></td>
              <td>Complete budget for 2 adults (Luxury Tier · Zero hidden expenses)</td>
              <td style="text-align: right; font-family: 'JetBrains Mono', monospace; font-size: 9.5pt;">₹94,300</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Field Notes / Susegad Advisory Box -->
      <div class="notes-box">
        <span class="notes-icon">🌿</span>
        <div>
          <strong>Explorer Field Notes:</strong> Goa's pace is governed by <em>Susegad</em> (unhurried contentment). Keep modest attire (covered shoulders/knees) for the Basilica. Dedicated chauffeur transit is pre-arranged as standard app-cabs (Uber/Ola) are restricted across districts.
        </div>
      </div>

      <!-- Page 2 Footer -->
      <div class="dossier-footer" style="margin-top: 6px;">
        <span>TRAILMATE TRAVEL DOSSIER • SHEET 2 OF 2</span>
        <span>DOC ID: TM-GOA-2026-NOV10-V2 • VERIFIED VIA TRAILMATE AI</span>
      </div>

    </div>
  </div>

</body>
</html>
"""

html_path = '/tmp/goa_dossier_aesthetic.html'
pdf_path = '/Users/pratyushraj/Downloads/goa-expedition-itinerary.pdf'

print(f"Writing aesthetic HTML template to {html_path}...")
with open(html_path, 'w', encoding='utf-8') as f:
    f.write(html_content)

print(f"Compiling PDF via Headless Chrome to {pdf_path}...")
cmd = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    f'--print-to-pdf={pdf_path}',
    html_path
]

res = subprocess.run(cmd, capture_output=True, text=True)
print(f"Chrome return code: {res.returncode}")
if os.path.exists(pdf_path):
    size = os.path.getsize(pdf_path)
    print(f"Success! PDF created: {pdf_path} ({size:,} bytes)")
else:
    print("Failed to create PDF!")
