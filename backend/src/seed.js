const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function seed() {
  try {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const userHash = await bcrypt.hash('User@123', 10);

    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      ['Incubyte Admin', 'admin@eventcraft.in', adminHash]
    );

    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       ON CONFLICT (email) DO NOTHING`,
      ['Anup Ojha', 'anup@eventcraft.in', userHash]
    );

    const sampleEvents = [
      {
        code: 'CRAFT-2026',
        name: 'Software Craftsmanship & TDD Summit',
        venue: 'GIFT City Convention Centre, Ahmedabad',
        category: 'conference',
        date: '2026-12-27T10:00:00.000Z',
        price: 799,
        seats: 45,
      },
      {
        code: 'INDIE-PUNE',
        name: 'Prateek Kuhad — Silhouettes Live',
        venue: 'Mahalakshmi Lawns, Pune',
        category: 'concert',
        date: '2026-12-30T19:30:00.000Z',
        price: 1499,
        seats: 120,
      },
      {
        code: 'BLR-DERBY',
        name: 'Bengaluru FC vs Mumbai City FC',
        venue: 'Sree Kanteerava Stadium, Bengaluru',
        category: 'sports',
        date: '2027-01-05T19:00:00.000Z',
        price: 650,
        seats: 4,
      },
      {
        code: 'PRITHVI-01',
        name: 'Mughal-e-Azam: The Broadway Musical',
        venue: 'NCPA Jamshed Bhabha Theatre, Mumbai',
        category: 'theatre',
        date: '2027-01-12T18:30:00.000Z',
        price: 1200,
        seats: 0,
      },
      {
        code: 'AI-CONF-27',
        name: 'Applied AI & Systems Engineering Forum',
        venue: 'HICC Novotel, Hyderabad',
        category: 'conference',
        date: '2027-01-18T09:30:00.000Z',
        price: 999,
        seats: 80,
      },
      {
        code: 'JPR-LIT-27',
        name: 'Jaipur Heritage Acoustic Evening',
        venue: 'Diggi Palace Lawns, Jaipur',
        category: 'concert',
        date: '2027-01-24T18:00:00.000Z',
        price: 499,
        seats: 60,
      },
    ];

    for (const ev of sampleEvents) {
      await pool.query(
        `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (event_code) DO NOTHING`,
        [ev.code, ev.name, ev.venue, ev.category, ev.date, ev.price, ev.seats]
      );
    }

    console.log('Seed completed! Admin: admin@eventcraft.in / Admin@123 | User: anup@eventcraft.in / User@123');
  } catch (err) {
    console.error('Seed failed:', err);
  } finally {
    await pool.end();
  }
}

seed();