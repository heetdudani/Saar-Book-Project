# Frontend — Saar Books software store (React + Vite)

See the main README one folder up for the full setup.

```bash
npm install
npm run dev        # http://localhost:5173
```

The API address comes from `VITE_API_URL` (default `http://localhost:4000`). Copy `.env.example` to `.env` to change it.

## Structure

- `src/pages/` — storefront: `Store` (landing page), `ProductPage`, `Checkout`, `OrderPage` (simulated payment), `Account`, plus About / Contact / legal pages
- `src/pages/admin/` — admin panel: Dashboard, Products (drag-and-drop order), ProductEditor, Keys, Orders, Users, Settings
- `src/components/StoreBits.jsx` — shared UI: badges, stars, copy-key, login form, Apply Licence Code form, loading / empty / error states
- `src/api.js` — fetch wrapper (adds the login token, turns API errors into readable messages)
- `src/auth.jsx` — login state
- `index.css`, `pages.css`, `store.css`, `admin.css` — styles (design follows saarbooks.co.in)
