# Saar Books — Software Store (assignment)

A software store for Saar Books. Customers buy one or more accounts through a **simulated** payment, get one licence key per account and activate keys with **Apply Licence Code**. Admins publish and order products, issue and revoke keys, and trace every key from issue to activation.

| Part | Stack | Runs on |
|---|---|---|
| `frontend/` | React 18 + Vite + React Router | http://localhost:5173 |
| `backend/` | Next.js 14 (API routes only) + SQLite (`better-sqlite3`) + JWT | http://localhost:4000 |

## 1. Setup

Requires **Node.js 20 or newer**. Run the API and the website in two terminals:

```bash
# terminal 1 — API
cd backend
npm install
npm run dev        # http://localhost:4000 (uses backend/data/store.db)

# terminal 2 — website
cd frontend
npm install
npm run dev        # open http://localhost:5173
```

- **Database and images are included:** the sample database is at `backend/data/store.db` and the product images are in `backend/uploads/`, so the store works as soon as `npm run dev` starts. If the database file is missing, the first run creates it, and the images, from the sample data.
- Reset to the original sample data: stop the API, then `cd backend && npm run seed`.
- Optional settings: copy `backend/.env.example` → `backend/.env.local` and `frontend/.env.example` → `frontend/.env`.

## 2. Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@saarbooks.test | Admin@123 |
| Teacher (buyer) | teacher@saarbooks.test | Demo@123 |
| Student 1 | student1@saarbooks.test | Demo@123 |
| Student 2 | student2@saarbooks.test | Demo@123 |
| Student 3 | student3@saarbooks.test | Demo@123 |

New accounts can also be created on the website.

## 3. Sample data and keys

- **Products** (in store order): Maths Lab (₹499), Phonics Raindrops, GK Quest, STEM Lab Simulator, Art School Studio, Hindi Sopan Interactive, My Picture Library — all published with images. *Smart Class Board* is a draft; *Typing Tutor* is on hold.
- **The PRD example:** the teacher bought 3 Maths Lab accounts (order `SB-2026-100001`, ₹1,497). Student 1 activated one key, so the admin sees one activated and two unused keys. The teacher also has a failed and a cancelled order.

| Key | State | Try | Expected |
|---|---|---|---|
| `SB-MLAB-STU2-2026` | Maths Lab, unused | as Student 2 | activates |
| `SB-MLAB-STU1-2026` | already used by Student 1 | as anyone else | “already used by another account” |
| `SB-GKQZ-DIYA-0001` | GK Quest, reserved for Student 2 | as Student 1 | “reserved for a different account” |
| `SB-PHON-OPEN-0001` | Phonics Raindrops, unused | on the Maths Lab page | says the key is for Phonics Raindrops |
| `SB-STEM-EXPD-0001` | expired | anyone | “expired on …” |
| `SB-ARTS-RVKD-0001` | revoked | anyone | “revoked” |
| `SB-NOPE-NOPE-0000` | does not exist | anyone | “could not find this licence key” |

Step-by-step checks for every PRD test are in **[docs/GUIDE.md](docs/GUIDE.md)**.

## 4. Assumptions

- A licence key is for one product and one account. Statuses: Unused, Activated, Expired, Revoked.
- Keys are valid for **calendar months from issue** (default 3, set in Admin → Settings; 31 Jan + 1 month = 28/29 Feb). Activating a key does not restart the clock.
- Purchase keys go to the first account that redeems them. Keys an admin assigns to an email can only be used by that email (the person can sign up with it later).
- “Hold” and “unpublish” are the same action. Drafts need only a title; publishing needs every field.
- Products on hold or deleted keep their existing keys working; deleting is a soft delete, so orders and key history stay.
- One order is for one product, 1–100 accounts. Prices are whole rupees.
- Product titles are at most 80 characters and URL slugs at most 60 (checked in the editor and on the server).
- An account can have only one active key per software. A second key for the same software is refused until the first one expires or is revoked.
- Ratings, reviews and contact details are sample data.

## 5. Known limitations

- Payments are simulated: no gateway, invoice or email.
- Demo sign-in only: no password reset or email verification. Logging out clears the browser; the token stays valid until it expires.
- SQLite and uploaded images live on the API server’s disk, so the API needs one always-on server (not serverless). The SQL is plain, so moving to PostgreSQL or to another backend such as FastAPI is straightforward.
- Limits on wrong logins, wrong keys and contact messages are kept in server memory and reset when the API restarts.
- Contact messages are saved for admins (Admin → Messages); no email is sent.
- Real software delivery is out of scope; “Open software” opens a demo window.

## More

- [docs/GUIDE.md](docs/GUIDE.md) — how to check each PRD test, licence rules, extra features (software usage, real-time updates, loading screen, messages, payment success page, opening software from an order, purchase details on the product page, site dialogs and dropdowns, welcome message after login, “saved” confirmation in the product editor) and project structure.
- [backend/docs/API.md](backend/docs/API.md) — API reference.
