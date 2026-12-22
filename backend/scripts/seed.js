// Demo data for reviewers. Keys are fixed so the README can list them.
//   node scripts/seed.js --if-empty   (runs automatically before `npm run dev`)
//   node scripts/seed.js --reset      (wipe and recreate: `npm run seed`)
import fs from 'node:fs'
import path from 'node:path'

const reset = process.argv.includes('--reset')
const DB_FILE = path.join(process.cwd(), 'data', 'store.db')
if (reset) for (const f of [DB_FILE, DB_FILE + '-wal', DB_FILE + '-shm']) fs.rmSync(f, { force: true })

const { db, UPLOAD_DIR, addMonths } = await import('../lib/db.js')
const { hashPassword } = await import('../lib/auth.js')

if (!reset && db.prepare('SELECT COUNT(*) n FROM users').get().n > 0) {
  console.log('[seed] database already has data — skipping (run `npm run seed` to reset).')
  process.exit(0)
}

const BASE = (process.env.PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '')
const DAY = 864e5
const NOW = Date.now()

/* ---------- placeholder artwork ---------- */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const SEED_DIR = path.join(UPLOAD_DIR, 'seed')
fs.mkdirSync(SEED_DIR, { recursive: true })

const thumbSvg = (p) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.c1}"/><stop offset="1" stop-color="${p.c2}"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#g)"/><circle cx="660" cy="110" r="180" fill="#fff" opacity=".12"/><circle cx="730" cy="430" r="90" fill="#fff" opacity=".1"/>
<rect x="60" y="70" width="112" height="112" rx="28" fill="#fff"/>
<text x="116" y="150" font-family="Arial, sans-serif" font-size="60" font-weight="700" text-anchor="middle" fill="${p.c2}">${p.glyph}</text>
<text x="60" y="300" font-family="Arial, sans-serif" font-size="56" font-weight="700" fill="#fff">${esc(p.title)}</text>
<text x="60" y="350" font-family="Arial, sans-serif" font-size="24" fill="#fff" opacity=".92">${esc(p.art)}</text>
<text x="60" y="440" font-family="Arial, sans-serif" font-size="20" font-style="italic" font-weight="700" fill="#fff" opacity=".85">saar software</text></svg>`

const shotSvg = (p, title, v) => {
  const blocks = [
    `<rect x="60" y="150" width="320" height="230" rx="14" fill="${p.c1}" opacity=".18"/><rect x="410" y="150" width="330" height="60" rx="10" fill="#eef1f8"/><rect x="410" y="225" width="330" height="60" rx="10" fill="#eef1f8"/><rect x="410" y="300" width="230" height="60" rx="10" fill="${p.c1}"/>`,
    [0, 1, 2, 3].map((i) => `<rect x="${60 + i * 175}" y="150" width="155" height="155" rx="16" fill="${p.c1}" opacity="${0.25 + i * 0.18}"/>`).join('') + '<rect x="60" y="330" width="680" height="50" rx="10" fill="#eef1f8"/>',
    '<rect x="60" y="150" width="680" height="40" rx="8" fill="#eef1f8"/>' + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${80 + i * 110}" y="${370 - (40 + ((i * 53) % 150))}" width="70" height="${40 + ((i * 53) % 150)}" rx="6" fill="${p.c1}"/>`).join(''),
  ][v % 3]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="#f4f5f9"/>
<rect x="30" y="30" width="740" height="390" rx="18" fill="#fff" stroke="#e3e6ee"/><rect x="30" y="30" width="740" height="50" rx="18" fill="${p.c1}"/><rect x="30" y="62" width="740" height="18" fill="${p.c1}"/>
<circle cx="60" cy="55" r="7" fill="#fff" opacity=".7"/><circle cx="82" cy="55" r="7" fill="#fff" opacity=".7"/><circle cx="104" cy="55" r="7" fill="#fff" opacity=".7"/>
<text x="400" y="62" font-family="Arial, sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="#fff">${esc(p.title)}</text>
<text x="60" y="125" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#1c1c24">${esc(title)}</text>${blocks}</svg>`
}

/* ---------- products ---------- */
const R = (name, rating, text) => ({ name, rating, text })
const PRODUCTS = [
  {
    slug: 'maths-lab', title: 'Maths Lab', status: 'PUBLISHED', price: 499, rating: 4.7, reviewCount: 128, glyph: '∑', c1: '#2B3FA8', c2: '#18226b',
    category: 'Maths', audience: 'Primary (Grades 1–5)', tags: ['Maths', 'CPA method', 'Games'], art: 'Hands-on maths for Grades 1–5',
    short: 'Interactive maths lessons, games and quizzes that follow the textbook chapter by chapter.',
    description: 'Maths Lab turns every chapter into an animated lesson, followed by practice games and a short quiz. Teachers project it in class and children revisit lessons at home.\n\nEvery lesson follows the Concrete–Pictorial–Abstract approach: children first see objects move, then pictures, and only then numbers and symbols.',
    features: ['300+ animated lessons mapped to chapters', 'Practice games with instant feedback', 'Printable worksheets for every chapter', 'Progress report for each child'],
    screens: ['Lesson: place value', 'Practice games', 'Progress report'],
    reviews: [R('Meera K., teacher', 5, 'My Grade 3 class asks for Maths Lab every day. The place value lessons finally made it click.'), R('Rohan (parent)', 4, 'Good practice games. My son uses it for 15 minutes after school.'), R('Sunita, coordinator', 5, 'We bought accounts for the whole section — setup took ten minutes.')],
  },
  {
    slug: 'phonics-raindrops', title: 'Phonics Raindrops', status: 'PUBLISHED', price: 299, rating: 4.8, reviewCount: 214, glyph: 'Aa', c1: '#D7262B', c2: '#8f1217',
    category: 'English', audience: 'Pre-primary', tags: ['Phonics', 'Reading', 'Songs'], art: '42 sounds, songs and blending games',
    short: 'Learn all 42 letter sounds with songs, actions and blending games.',
    description: 'Phonics Raindrops teaches letter sounds in the order used by synthetic phonics programmes. Every sound has a song, an action and a set of short blending games that build real decoding.',
    features: ['42 sounds with songs and actions', 'Blending and segmenting games', 'Tricky-word practice', 'Parent mode for home use'],
    screens: ['Sound of the day', 'Blending game', 'Song player'],
    reviews: [R('Anjali, KG teacher', 5, 'The songs are catchy and the children remember the actions.'), R('Vikram (parent)', 5, 'My daughter can blend three-letter words after a month.')],
  },
  {
    slug: 'gk-quest', title: 'GK Quest', status: 'PUBLISHED', price: 249, rating: 4.5, reviewCount: 96, glyph: '?', c1: '#E39A00', c2: '#9c6100',
    category: 'General Knowledge', audience: 'Middle school (Grades 6–8)', tags: ['Quiz', 'Current affairs'], art: 'Quiz-show style general knowledge',
    short: 'Quiz-show style general knowledge with weekly current-affairs packs.',
    description: 'GK Quest turns the GK period into a quiz show. Split the class into teams, pick a topic and let the buzzer decide. Every grade has 40 quizzes plus a weekly current-affairs pack.',
    features: ['320 quizzes across grades', 'Team mode with buzzer and scores', 'Weekly current-affairs packs', 'Printable answer sheets'],
    screens: ['Quiz show', 'Team scores', 'Topic picker'],
    reviews: [R('Farhan, Grade 7', 4, 'Team mode is super fun.'), R('Ms. Iyer', 5, 'Saves me hours of quiz preparation every week.')],
  },
  {
    slug: 'stem-lab-simulator', title: 'STEM Lab Simulator', status: 'PUBLISHED', price: 599, rating: 4.6, reviewCount: 71, glyph: '⚗', c1: '#1A9BBF', c2: '#0b5f78',
    category: 'Science', audience: 'Middle school (Grades 6–8)', tags: ['Science', 'Experiments', 'STEM'], art: 'Safe virtual science experiments',
    short: 'Run 120 science experiments safely on screen — circuits, levers, plants and more.',
    description: 'Every experiment has a guided mode and a free-play mode. Children change one variable at a time and see the result as a live graph, building real scientific thinking.',
    features: ['120 virtual experiments', 'Guided and free-play modes', 'Live graphs of results', 'Teacher worksheets and answer keys'],
    screens: ['Electric circuits', 'Lever experiment', 'Results graph'],
    reviews: [R('Mr. Dsouza, science', 5, 'Perfect when the lab is not available.'), R('Kavya, Grade 8', 4, 'The circuits module is my favourite.')],
  },
  {
    slug: 'art-school-studio', title: 'Art School Studio', status: 'PUBLISHED', price: 349, rating: 4.4, reviewCount: 58, glyph: '✎', c1: '#8E44AD', c2: '#592273',
    category: 'Art', audience: 'Primary (Grades 1–5)', tags: ['Art', 'Drawing', 'Creativity'], art: 'Step-by-step drawing lessons',
    short: 'Step-by-step drawing and colour lessons with a digital canvas and class gallery.',
    description: 'Watch each drawing being built line by line, pause at any step, then try it yourself on the digital canvas. Save the best work to a class gallery.',
    features: ['150 step-by-step lessons', 'Digital canvas with brushes', 'Colour theory mini-games', 'Class gallery'],
    screens: ['Lesson steps', 'Digital canvas', 'Class gallery'],
    reviews: [R('Ritu, art teacher', 4, 'Children love the gallery.'), R('Aarav (parent)', 5, 'Calm, creative screen time.')],
  },
  {
    slug: 'hindi-sopan-interactive', title: 'Hindi Sopan Interactive', status: 'PUBLISHED', price: 399, rating: 4.6, reviewCount: 83, glyph: 'अ', c1: '#F26B1D', c2: '#a3420b',
    category: 'Hindi', audience: 'Primary (Grades 1–5)', tags: ['Hindi', 'Reading', 'Writing'], art: 'Hindi reading and writing',
    short: 'Animated Hindi lessons with stroke-by-stroke letter writing and read-along stories.',
    description: 'Children trace every akshar stroke by stroke, hear it spoken and read short stories with word-by-word highlighting.',
    features: ['Stroke-order animations for every letter', 'Read-along stories', 'Matra practice games', 'Chapter-wise worksheets'],
    screens: ['Letter tracing', 'Read-along story', 'Matra game'],
    reviews: [R('Pooja, Hindi teacher', 5, 'The stroke animations are excellent.'), R('Nikhil (parent)', 4, 'Great for children who speak little Hindi at home.')],
  },
  {
    slug: 'my-picture-library', title: 'My Picture Library', status: 'PUBLISHED', price: 199, rating: 4.3, reviewCount: 42, glyph: '▣', c1: '#2FA36B', c2: '#17653f',
    category: 'English', audience: 'Teachers', tags: ['Vocabulary', 'Flash cards'], art: '2,000 picture cards',
    short: 'A library of 2,000 picture cards for vocabulary, sorting and storytelling activities.',
    description: 'Search, sort and project picture cards in seconds. Build your own sets for themes, print them as flash cards, or use the built-in sorting games.',
    features: ['2,000 illustrated picture cards', 'Create and save your own sets', 'Print flash cards in 3 sizes', 'Sorting and matching games'],
    screens: ['Card library', 'Build a set', 'Sorting game'],
    reviews: [R('Special educator, Pune', 5, 'Invaluable for my speech sessions.')],
  },
  {
    slug: 'smart-class-board', title: 'Smart Class Board', status: 'DRAFT', price: 0, rating: 0, reviewCount: 0, glyph: '▤', c1: '#0f8a9d', c2: '#08525d',
    category: 'Teacher tools', audience: 'Teachers', tags: ['Whiteboard'], art: 'Whiteboard toolkit (coming soon)',
    short: 'Rulers, protractors, timers and graph paper for your smart board.', description: '', features: [], screens: [], reviews: [],
  },
  {
    slug: 'typing-tutor', title: 'Typing Tutor', status: 'HOLD', price: 149, rating: 4.1, reviewCount: 37, glyph: '⌨', c1: '#55585f', c2: '#2c2e33',
    category: 'Computers', audience: 'Middle school (Grades 6–8)', tags: ['Typing', 'Computers'], art: 'Touch-typing in 20 lessons',
    short: 'Touch-typing in 20 short lessons with speed tests and certificates.',
    description: 'Typing Tutor teaches touch-typing through short daily lessons, games and weekly speed tests. This listing is on hold while a new version is prepared.',
    features: ['20 guided lessons', 'Speed and accuracy tests', 'Certificates'], screens: ['Home row lesson', 'Speed test', 'Certificate'],
    reviews: [R('Lab in-charge', 4, 'Simple and effective.')],
  },
]

const insertProduct = db.prepare(`INSERT INTO products (slug, title, short_description, description, category, audience, tags, features, reviews, thumbnail, screenshots,
  price, rating, review_count, validity_months, status, sort_order, created_at, updated_at, published_at)
  VALUES (@slug, @title, @short, @description, @category, @audience, @tags, @features, @reviews, @thumbnail, @screenshots,
  @price, @rating, @reviewCount, 3, @status, @sort, @created, @created, @published)`)
const pid = {}
PRODUCTS.forEach((p, i) => {
  fs.writeFileSync(path.join(SEED_DIR, `${p.slug}.svg`), thumbSvg(p))
  const shots = p.screens.map((t, k) => {
    fs.writeFileSync(path.join(SEED_DIR, `${p.slug}-${k + 1}.svg`), shotSvg(p, t, k))
    return `${BASE}/api/uploads/seed/${p.slug}-${k + 1}.svg`
  })
  pid[p.slug] = insertProduct.run({
    ...p, tags: JSON.stringify(p.tags), features: JSON.stringify(p.features), reviews: JSON.stringify(p.reviews),
    thumbnail: `${BASE}/api/uploads/seed/${p.slug}.svg`, screenshots: JSON.stringify(shots), sort: i + 1,
    created: NOW - 120 * DAY, published: p.status === 'DRAFT' ? null : NOW - 120 * DAY,
  }).lastInsertRowid
})
db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('default_validity_months', '3')").run()

/* ---------- users ---------- */
const addUser = db.prepare('INSERT INTO users (name, email, password_hash, role, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)')
const uid = {}
for (const [k, name, email, pass, role] of [
  ['admin', 'Saar Admin', 'admin@saarbooks.test', 'Admin@123', 'ADMIN'],
  ['teacher', 'Priya Sharma', 'teacher@saarbooks.test', 'Demo@123', 'USER'],
  ['s1', 'Aarav Patel', 'student1@saarbooks.test', 'Demo@123', 'USER'],
  ['s2', 'Diya Mehta', 'student2@saarbooks.test', 'Demo@123', 'USER'],
  ['s3', 'Kabir Shah', 'student3@saarbooks.test', 'Demo@123', 'USER'],
]) uid[k] = addUser.run(name, email, hashPassword(pass), role, NOW - 60 * DAY, NOW - 2 * DAY).lastInsertRowid

/* ---------- orders and keys ---------- */
const addOrder = db.prepare(`INSERT INTO orders (ref, user_id, product_id, quantity, unit_price, total, status, idempotency_key, attempts, created_at, updated_at, paid_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
const addKey = db.prepare(`INSERT INTO licenses (code, product_id, source, order_id, issued_by, assigned_email, issued_at, expires_at, activated_by, activated_at, revoked_at, revoked_by, revoke_reason)
  VALUES (@code, @product, @source, @order, @issuedBy, @assigned, @issued, @expires, @actBy, @actAt, @revAt, @revBy, @revReason)`)
const addEvent = db.prepare('INSERT INTO license_events (license_id, code, type, reason, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')

function key(k) {
  const issued = NOW - k.daysAgo * DAY
  const row = {
    code: k.code, product: pid[k.product], source: k.order ? 'ORDER' : 'MANUAL', order: k.order || null, issuedBy: k.order ? null : uid.admin,
    assigned: k.assigned || null, issued, expires: addMonths(issued, k.months || 3),
    actBy: k.activatedBy ? uid[k.activatedBy] : null, actAt: k.activatedBy ? issued + (k.actAfter || 1) * DAY : null,
    revAt: k.revoked ? NOW - DAY : null, revBy: k.revoked ? uid.admin : null, revReason: k.revoked || null,
  }
  const id = addKey.run(row).lastInsertRowid
  addEvent.run(id, null, 'ISSUED', k.order ? 'Order' : k.assigned ? `Assigned to ${k.assigned}` : null, k.order ? null : uid.admin, issued)
  if (row.actBy) addEvent.run(id, null, 'ACTIVATED', null, row.actBy, row.actAt)
  if (row.revAt) addEvent.run(id, null, 'REVOKED', row.revReason, uid.admin, row.revAt)
  return id
}

// The PRD example: a teacher buys 3 Maths Lab accounts at ₹499 = ₹1,497; one student has activated a key.
const t1 = NOW - 5 * DAY
const failed = addOrder.run('SB-2026-100000', uid.teacher, pid['maths-lab'], 3, 499, 1497, 'FAILED', 'seed-1', 1, t1 - 3600e3, t1 - 3600e3, null).lastInsertRowid
const o1 = addOrder.run('SB-2026-100001', uid.teacher, pid['maths-lab'], 3, 499, 1497, 'PAID', 'seed-2', 1, t1, t1, t1).lastInsertRowid
addOrder.run('SB-2026-100002', uid.teacher, pid['gk-quest'], 1, 249, 249, 'CANCELLED', 'seed-3', 1, t1 + 3600e3, t1 + 3600e3, null)
key({ code: 'SB-MLAB-STU1-2026', product: 'maths-lab', order: o1, daysAgo: 5, activatedBy: 's1' })
key({ code: 'SB-MLAB-STU2-2026', product: 'maths-lab', order: o1, daysAgo: 5 })
key({ code: 'SB-MLAB-STU3-2026', product: 'maths-lab', order: o1, daysAgo: 5 })

// Manual keys issued by the admin
key({ code: 'SB-GKQZ-DIYA-0001', product: 'gk-quest', assigned: 'student2@saarbooks.test', daysAgo: 2 })
key({ code: 'SB-PHON-OPEN-0001', product: 'phonics-raindrops', daysAgo: 3 })
key({ code: 'SB-PHON-OPEN-0002', product: 'phonics-raindrops', daysAgo: 3 })
key({ code: 'SB-STEM-EXPD-0001', product: 'stem-lab-simulator', daysAgo: 100 })
key({ code: 'SB-ARTS-RVKD-0001', product: 'art-school-studio', daysAgo: 20, activatedBy: 's3', actAfter: 2, revoked: 'Issued by mistake (demo)' })
key({ code: 'SB-TYPE-HOLD-0001', product: 'typing-tutor', daysAgo: 10 })

// Past software usage (extra feature): when keys were opened and closed
const addSession = db.prepare('INSERT INTO sessions (token, license_id, user_id, device, started_at, last_seen_at, ended_at, end_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
const kid = (code) => db.prepare('SELECT id FROM licenses WHERE code = ?').get(code).id
for (const [code, user, daysAgo, mins, reason, device] of [
  ['SB-MLAB-STU1-2026', 's1', 3, 35, 'CLOSED', 'Chrome on Windows'],
  ['SB-MLAB-STU1-2026', 's1', 2, 50, 'CLOSED', 'Chrome on Android'],
  ['SB-MLAB-STU1-2026', 's1', 1, 20, 'TIMEOUT', 'Chrome on Windows'],
  ['SB-ARTS-RVKD-0001', 's3', 1.2, 15, 'REVOKED', 'Safari on iOS'],
]) {
  const start = NOW - daysAgo * DAY
  addSession.run(`seed-${code}-${daysAgo}`, kid(code), uid[user], device, start, start + mins * 60e3, start + mins * 60e3, reason)
}

// A couple of failed attempts so the history is not empty
addEvent.run(null, 'SB-XXXX-XXXX-0000', 'ACTIVATION_FAILED', 'UNKNOWN_KEY', uid.s2, NOW - DAY)
addEvent.run(db.prepare("SELECT id FROM licenses WHERE code = 'SB-STEM-EXPD-0001'").get().id, null, 'ACTIVATION_FAILED', 'EXPIRED', uid.s1, NOW - DAY / 2)
void failed

console.log(`[seed] done — ${PRODUCTS.length} products, ${Object.keys(uid).length} users, ${db.prepare('SELECT COUNT(*) n FROM licenses').get().n} keys.`)
console.log('[seed] admin@saarbooks.test / Admin@123 · teacher@saarbooks.test / Demo@123 · student1..3@saarbooks.test / Demo@123')
