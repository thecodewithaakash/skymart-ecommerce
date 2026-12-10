# SkyMart storefront

A fashion-focused React storefront built with Vite, Tailwind CSS, Axios, React Router, and React Hook Form.

## Run locally

1. Start the API from `server` with `node src/server.js`.
2. In `client`, run `npm install` and then `npm run dev`.
3. Open the Vite URL shown in the terminal.

The development server proxies `/api` requests to `http://localhost:3000`. Set `VITE_API_BASE_URL` when the API is hosted at a different URL; a separately hosted frontend also needs the API to allow its origin.

The storefront reads live products from the API and supports:

- customer registration, login, refresh, logout, and account data
- server-backed cart creation, updates, removal, and checkout
- seller product creation, listing management, editing, and deletion
- Razorpay order creation and payment verification
- AI shopping assistance, recommendations, and seller inventory analytics

The public registration flow creates customer accounts. Seller accounts are provided or promoted through the backend data model.

## AI shopping features

The storefront includes a catalog-grounded shopping assistant, preference-based product recommendations, and seller-only inventory insights. These features require the backend's NVIDIA API configuration; when it is missing, the UI shows the API's configuration message instead of returning demo AI content. Seller insights report inventory only because the API does not yet have orders or sales data.

## Frontend structure and session

- `src/pages` contains the storefront, product, account, cart, and seller screens.
- `src/components` contains reusable UI such as product cards.
- `src/contexts` owns authentication and cart state.
- `src/api.js` configures API requests, cookie-based token refresh, and error messages.

The access token exists only in React context and memory; it is not written to browser storage. On page load, the client exchanges the server’s HttpOnly refresh-token cookie for a new access token. The cart alone is persisted in local storage.

Product routes used by the client:

- `GET /api/products` and `GET /api/products/:id` for browsing.
- `POST /api/product` to create a seller listing.
- `GET /api/seller/products`, `PUT /api/product/:id`, and `DELETE /api/product/:id` for seller inventory management. These require a seller access token.
