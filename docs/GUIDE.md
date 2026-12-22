# Saar Books Software Store — reviewer guide

More detail behind the [README](../README.md): how to check each PRD test, the licence rules, the extra features and the code layout.

## Sample keys (full list)

| Key | Product | State | Try it as | Expected result |
|---|---|---|---|---|
| `SB-MLAB-STU1-2026` | Maths Lab | Activated by Student 1 | any other user | “already used by another account” |
| `SB-MLAB-STU2-2026` | Maths Lab | Unused | Student 2 | Activates |
| `SB-MLAB-STU3-2026` | Maths Lab | Unused | Student 3 | Activates |
| `SB-GKQZ-DIYA-0001` | GK Quest | Unused, assigned to student2 | Student 1 → rejected, Student 2 → activates | |
| `SB-PHON-OPEN-0001` / `-0002` | Phonics Raindrops | Unused | anyone | Activates (on the Maths Lab page it is rejected as “for another product”) |
| `SB-STEM-EXPD-0001` | STEM Lab Simulator | Expired | anyone | “expired on …” |
| `SB-ARTS-RVKD-0001` | Art School Studio | Revoked (was used by Student 3) | anyone | “revoked” — Student 3 shows *Revoked* in My software |
| `SB-TYPE-HOLD-0001` | Typing Tutor (on hold) | Unused | anyone | Activates through `/software/typing-tutor` even though the listing is hidden |
| `SB-NOPE-NOPE-0000` | — | Does not exist | anyone | “could not find this licence key” |

## 1. How to demonstrate each test from the PRD

1. **Publish and reorder** — Admin → Products → drag a row (or use ▲▼) → “Order saved”. Open the store: products appear in the new order. Customers have no admin menu and the API answers *403 Admins only* to them.
2. **Retry checkout** — As the teacher open Maths Lab → Buy Now → 3 accounts → Continue to payment → *Simulate failure* (no keys) → *Pay — success*. Exactly three keys appear. Double-click the button or refresh the page: still three keys (the order moves to PAID only once and the checkout is idempotent).
3. **Validate a code** — Use the sample keys above on a product page or under My Account → Apply licence code. Each failure explains why and the key is left unchanged.
4. **Use one key twice** — Two users submit the same unused key at the same moment: the database claims it with one atomic update, so only one succeeds. Admin → Licence keys shows the right user and activation time.
5. **Issue and revoke** — Admin → Licence keys → Generate keys → choose a product, assign `student1@saarbooks.test` → copy the code. Student 1 activates it. Admin opens the key → Revoke. Student 1’s access ends at once; the key still shows who activated it and when, and who revoked it.
6. **Hold and republish** — Admin → Products → *Hold* on a product. It disappears from the store and Buy Now / checkout / saved checkout links are blocked; existing keys still activate through the product link. *Publish* brings it back.

## 2. Licence rules implemented

- One key = one product = one account. Statuses: **Unused, Activated, Expired, Revoked**.
- Purchase keys are unassigned and belong to the first account that redeems them. Admin-assigned keys can only be used by that email.
- **One active key per software per account:** a second key for the same software is refused (“already active on your account until …”) until the first one expires or is revoked. The check and the claim are one database update, so two keys sent at the same moment cannot both succeed.
- Validity is counted in **calendar months from issue** (10 Jan 10:00 + 3 months = 10 Apr 10:00; 31 Jan + 1 month = 28/29 Feb). Activation does not restart the clock.
- Default validity is 3 months (Admin → Settings). Each product has its own licence duration; admins can choose a validity when generating keys. Changes only affect keys issued later.
- Expired or revoked keys end access and cannot be activated; their history is kept.
- Hidden (on hold) or deleted products keep their existing keys working. Deleting is a soft delete — orders and key history stay.

## 3. Extra feature: software usage (open / close)

Not required by the PRD, added on top without changing any PRD rule.

- A user with an activated key sees **Open software** (My Account → My software, or the product page). It opens a demo software window; real software delivery is out of scope.
- While open, the window sends a signal every 30 s. Closing it (button, tab close or leaving the page) records the close time. No signal for 90 s counts as closed.
- **One place at a time per key:** opening it in another browser or device shows “Already open somewhere else” with **Open here instead**, which closes the other one. In the same browser (reload, a second tab, opening it again) it simply opens; the older tab closes with “Opened in another tab”. Each browser keeps a random id (`sb-device`) for this.
- **Open from an order:** My orders and the order page have **Open software**. If the buyer has not activated a key yet, **Use a key & open** activates one of the order’s unused keys on their own account (after asking) and opens the software.
- Revoking a key closes the open software within about a second; when a key expires it closes within a few seconds of the expiry time.
- Who sees it: the student (“In use now” / “Last used 21 Dec, 3:40 – 4:15 pm”), the teacher who bought the keys (per key in My orders and on the order page), and the admin (Usage column and session history on each key, “In use right now” on the dashboard, CSV export).
- Sample data: Student 1 has three past sessions on `SB-MLAB-STU1-2026`.

### Real-time updates

Pages update by themselves — no refresh needed. The API keeps one Server-Sent Events stream open (`GET /api/events`). Whenever products, orders, keys or software usage change, it sends a small event (no private data) and each open page reloads its own data through the normal API. Examples: the admin dashboard shows a student opening or closing the software within a second; the teacher’s order page shows a key being activated; putting a product on hold removes it from an open store page. The admin sidebar shows “Live updates on”, and the connection reconnects by itself.

### Other protections and admin tools

- **Payment:** paying shows a “Processing your payment” screen, then a success page with the order summary and the keys.
- **Product page for buyers:** someone who bought the software sees “You bought N accounts” with how many keys are activated or unused, until when they are valid, and links to the orders.
- **Dialogs and dropdowns:** confirmations (delete, revoke, leave without saving) use the site’s own centred dialog box, and every dropdown uses one shared design (`components/Dialog.jsx`, `components/Select.jsx`). Category and audience in the product editor can be picked from the list or typed.
- **Welcome and saved messages:** after logging in, a “Welcome back, …” card slides in at the top right for a few seconds (“Welcome to Saar Books, …” after sign-up). Saving, publishing or holding a product shows a “Saved” dialog that says what happened.
- **Length limits:** product title up to 80 characters and URL slug up to 60; the editor shows a counter.
- **Form errors:** a field that needs fixing turns red with its message under it; the message clears as soon as the field is edited.

- **Too many wrong attempts:** 5 wrong passwords for one email lock that email for 15 minutes; 10 wrong licence keys from one account pause activation for 10 minutes; the contact form accepts 5 messages per email per hour. The limits are kept in server memory and reset when the API restarts.
- **Contact messages:** the Contact page and demo-request form save to the database. Admins read them under **Admin → Messages** (unread count in the menu, mark read/unread, reply by email, delete).
- **Product editor:** a new product's URL slug is filled in from the title as you type (edit it by hand to override; clear it to go back to automatic). Existing products keep their slug so old links keep working. Leaving the editor with unsaved changes asks first.
- **Sign-in in several tabs:** logging in or out in one tab updates the other tabs.
- **Loading screen:** a book with turning pages shows while logging in (at least 0.7 s), for a short moment (0.45 s) when moving to another page, and on refresh while the saved login is checked. A page that is still waiting for its data shows the same book in place of its content.

## 4. Project structure

```
backend/
  app/api/...            REST endpoints (see [backend/docs/API.md](../backend/docs/API.md))
  lib/schema.sql         database tables
  lib/store.js           key generation, key status, product validation
  lib/usage.js           software usage sessions (extra feature)
  lib/events.js          real-time change events (Server-Sent Events)
  lib/ratelimit.js       limits on wrong logins, wrong keys and contact messages
  lib/messages.js        contact message format (Admin → Messages)
  scripts/seed.js        sample products, users, orders and keys
frontend/
  src/pages/             storefront pages
  src/pages/admin/       admin panel (Dashboard, Products, Keys, Orders, Users, Messages, Settings)
  src/components/        shared UI
  src/components/BookLoader.jsx   book loading screen (login, page change, refresh)
  src/components/Dialog.jsx       site dialog boxes (confirm, prompt, alert)
  src/components/Select.jsx       shared dropdown (also lets you type a new value)
  src/components/OpenSoftware.jsx "Open software" / "Use a key & open" from an order
  src/ui.css             button colours, dialogs, dropdowns, field errors, payment pages
  src/loader.css         styles for the book loader
  src/unsaved.js         "unsaved changes" warning in the product editor
  src/live.js            real-time updates (useLive hook)
```
