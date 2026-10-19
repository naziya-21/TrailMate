#!/usr/bin/env node
/**
 * scripts/generate_aesthetic_pdf.js
 * Generates the 2-page editorial, archival travel dossier PDF for the Goa Expedition Itinerary
 * using server/services/pdfService.js directly.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateItineraryPdfBuffer } from '../server/services/pdfService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('[generate_aesthetic_pdf] Building high-density photo-rich Goa itinerary PDF...');

  const trip = {
    destination: 'Goa',
    homeCity: 'DEL',
    selectedFlight: {
      airline: 'IndiGo Nonstop (Airbus A321neo)',
      flightNumber: '6E-2041',
      from: 'DEL (T3)',
      to: 'GOI (Dabolim)',
      departureTime: '08:15 AM',
      arrivalTime: '11:00 AM',
      price: '₹14,500',
    },
    selectedHotel: {
      name: 'Taj Exotica Resort & Spa',
      location: 'Calwaddo, Benaulim Beachfront, Salcete, South Goa 403716',
      rating: 4.8,
      price: '₹22,000 / night',
      type: 'Premium Sea-Facing Sunset Villa',
    }
  };

  const itinerary = {
    destination: 'Goa',
    days: [
      {
        dayNumber: 1,
        date: 'Nov 10, 2026',
        title: 'Arrival & South Goa Coastal Serenity',
        stops: [
          {
            time: '11:30 AM',
            name: 'Check-in at Taj Exotica Resort & Spa',
            description: 'Arrival transfer via scenic palm roads from Dabolim Airport. Unpack, refresh, and savor fresh chilled coconut water overlooking manicured lawns and the sea.'
          },
          {
            time: '04:00 PM',
            name: 'Benaulim Beach Shoreline Walk',
            description: 'Gentle golden-hour stroll along Benaulim’s peaceful white sands. Watch traditional wooden outrigger boats resting on the tideline as the sun sets over the Arabian Sea.'
          },
          {
            time: '07:30 PM',
            name: "Fisherman's Wharf Waterside Dinner",
            description: 'Celebrated open-air riverside culinary feast on the banks of the Sal River. Savor fresh Kingfish peri-peri, butter garlic tiger prawns, and Goan red rice with live music.'
          }
        ]
      },
      {
        dayNumber: 2,
        date: 'Nov 11, 2026',
        title: 'Old Goa UNESCO Heritage & Inland Spice Plantations',
        stops: [
          {
            time: '09:30 AM',
            name: 'Basilica of Bom Jesus (Old Goa)',
            description: 'UNESCO World Heritage landmark completed in 1605. Baroque basalt architecture housing the sacred relics of St. Francis Xavier in a silver mausoleum with 17th-century wood carvings.'
          },
          {
            time: '01:00 PM',
            name: 'Sahakari Spice Farm Guided Tour & Lunch (Ponda)',
            description: 'Aromatic walking tour amidst vanilla vines, cardamom pods, cinnamon bark, and betel palms. Concludes with a traditional Saraswat Goan buffet lunch served hot on organic betel-nut plates.'
          },
          {
            time: '05:00 PM',
            name: 'Fontainhas Latin Quarter Walking Tour (Panaji)',
            description: 'Asia’s only surviving Portuguese Latin quarter. Wander past pastel yellow, terracotta, and indigo villas, handmade Azulejo ceramic tiles, and vintage bakeries (Confeitaria 31 De Janeiro).'
          }
        ]
      },
      {
        dayNumber: 3,
        date: 'Nov 12, 2026',
        title: 'Deep South Crescent Bays & Arabian Sea Sunset',
        stops: [
          {
            time: '10:00 AM',
            name: 'Palolem Beach Sea Kayaking & Monkey Island',
            description: 'Tandem ocean kayaking in the crystal-clear crescent bay of Palolem. Calm turquoise swells surrounded by emerald headlands; sea eagles and dolphins are frequent morning visitors.'
          },
          {
            time: '05:30 PM',
            name: 'Mandovi River Sunset Cruise (Panaji Pier)',
            description: 'Twilight voyage along the Mandovi estuary. Watch the sunset illuminate historic Reis Magos Fort while enjoying traditional Goan folk performances (Dekhnni, Fugdi, and Corridinho dances).'
          }
        ]
      }
    ],
    estimatedBudget: {
      flights: 29000,
      stay: 44000,
      food: 14500,
      activities: 6800,
      total: 94300
    }
  };

  const buffer = await generateItineraryPdfBuffer(trip, itinerary);
  const outputPath = '/Users/pratyushraj/Downloads/goa-expedition-itinerary.pdf';
  fs.writeFileSync(outputPath, buffer);

  console.log(`[generate_aesthetic_pdf] Successfully compiled to ${outputPath} (${buffer.length.toLocaleString()} bytes)`);
}

main().catch(err => {
  console.error('[generate_aesthetic_pdf] Error:', err);
  process.exit(1);
});
