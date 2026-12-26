# Raaga Artspace 🎨✨

A modern spiritual art e-commerce platform built with Next.js, TypeScript, PostgreSQL, Prisma, Material UI, Tailwind CSS, Zustand, and TanStack Query.

Raaga Artspace allows customers to explore mindful artworks, place orders online, and experience soulful digital art in a peaceful modern UI.

---

## 🌿 Project Vision

Raaga Artspace is designed as a calm digital sanctuary where users can:
- Explore handmade trays, Ganesha idols, frames and paintings
- Ask for a custom order, with photos of what they have in mind
- Pay online with Razorpay (UPI, cards, net banking, wallets)
- Track, cancel and return orders, with or without an account

Admins can:
- Add products with several photos, options and box contents
- Read and follow up custom order requests
- Pack, ship, cancel and refund orders, and handle returns
- Track revenue and metrics
- Control inventory levels
- View real-time analytics

---

## 🖼 Artwork Example

The platform supports artworks like:
- **Shiva Canvas Art** (Minimalist representation of Lord Shiva)
- **Sacred Mandala** (Symmetrical pattern drawings)
- **Lotus Harmony Zen Painting** (Watercolor lotus landscape)
- **Mindful Meditation Line Art** (Meditation abstract figure)

Customers can browse artworks visually and place orders directly from the website.

---

## 🚀 Tech Stack

- **Frontend**: Next.js (App Router, Server Components & Client Leaf Nodes), TypeScript, Material UI v9 (components, icons, tables, charts), Tailwind CSS v4 (page layout), Framer Motion (drawer physics)
- **Backend**: Next.js API Routes, Node.js
- **Database**: PostgreSQL (via Prisma ORM)
- **State Management**: Zustand (cart persistence)
- **Server State Sync**: TanStack Query (caching catalog & stats)
- **Authentication**: NextAuth.js (secured Credentials Provider with hashed passwords via bcrypt)

---

## 🌟 Main Features

### 👩🎨 Admin Features
- ✅ **Manage Products**: Up to 8 photos each, price, stock, size, material, options to pick from and what is in the box. Photos are made smaller before they are uploaded.
- ✅ **Custom Orders**: Every request with its photos, buttons to contact the customer, a status and a private note.
- ✅ **Orders Dashboard**: What to pack (with the chosen option), where to send it, courier and tracking ID, cancel and refund.
- ✅ **Returns**: Approve or reject requests, then refund and restock when the parcel is back.
- ✅ **Revenue Analytics**: Live counters for total sales, active listings, customer count, and low-stock indicators.
- ✅ **Order Status Tracking**: Pending -> Processing -> Shipped -> Delivered. Payment status comes from Razorpay.

### 🛍 Customer Features
- ✅ **Explore Art Gallery**: Calm modern storefront showing catalog items.
- ✅ **Search & Filters**: Search, and filters for category (Chitra Charm, Little Ganesha, Frames, Paintings), price and size.
- ✅ **Custom Orders**: A form for one piece or many, with up to 3 photos. The studio agrees the price with the customer directly.
- ✅ **View Artwork Details**: Detailed server-side rendered pages for maximum SEO benefit.
- ✅ **Add to Cart**: Integrated sliding cart drawer managing variable quantities and stock limits.
- ✅ **Pay with Razorpay**: Prices, stock and payments are checked on the server, never taken from the browser.
- ✅ **My Orders**: Order history, cancellation before shipping, returns within 7 days, refunds and invoices.
- ✅ **Order Tracking Page**: Delivery progress, also for guests with their order number and email address.
- ✅ **Mobile Responsive UI**: Styled layouts with fluid beige/cream colors and Outifit typography.

---

## 🗂 Project Architecture

```
Customer Opens Website
          ↓
Next.js Frontend (Vercel)
          ↓
Artwork Images (Cloudinary)
          ↓
Orders Stored (Neon PostgreSQL)
          ↓
Payments (Razorpay)
```

---

## 📂 Folder Structure

```
src/
├── app/
│   ├── api/
│   │   ├── artworks/, reels/, users/, upload/, analytics/, profile/
│   │   ├── auth/               # Login, sign-up and password reset
│   │   ├── custom-orders/      # Requests from the custom order page, and their photos
│   │   ├── orders/             # Checkout, admin list, and per order: verify payment, cancel, return
│   │   ├── refunds/, returns/  # Admin actions
│   │   └── webhooks/razorpay/  # Razorpay reports payments and refunds here
│   ├── artworks/[id]/          # Product page
│   ├── custom-orders/          # Custom order form
│   ├── checkout/               # Address form and payment
│   ├── orders/                 # My Orders, order page, invoice, guest tracking
│   ├── admin/                  # Admin login and password reset
│   └── dashboard/              # Admin control center
├── components/                 # Shared UI
├── hooks/                      # Data for the admin pages
├── lib/                        # Server logic
│   ├── orders.ts               # Checkout, payment, expiry, cancelling, shipping
│   ├── refunds.ts, returns.ts, invoice.ts, stock.ts, custom-orders.ts
│   ├── razorpay.ts             # Razorpay API (server), pay.ts opens its window (browser)
│   ├── order-status.ts         # Every status and what is allowed in it
│   ├── site.ts, site-routes.ts # The shop and the admin as two websites
│   └── shop.ts                 # Shop rules: categories, payment time, return period, delivery days
├── store/                      # Bag and wishlist, kept in the browser
├── types/
└── proxy.ts                    # Keeps visitors out of the admin, and the shop and admin websites apart
```

---

## 🗄 Database

The schema is in `prisma/schema.prisma`, and changes to it are in `prisma/migrations`.

- **Artwork** is any product. If it has choices, such as "Rolled Canvas", the customer picks one.
- **Order** has one **OrderItem** per artwork and choice. Each line keeps a copy of the title and price, so editing an artwork never changes old orders.
- **Shipment**, **Refund**, **ReturnRequest** and **Invoice** belong to an order.
- **InvoiceCounter** gives invoices their numbers without gaps, for each financial year (`RA/26-27/0001`).
- **CustomOrder** is a request from the custom order page. Its photos are in **CustomOrderPhoto**, not in a public folder, and only admins can open them.

### How an order moves

```
Awaiting Payment -> Pending -> Processing -> Shipped -> Delivered -> Returned
       |               |____________|
       v                      v
    Expired               Cancelled (refunded)
```

Artworks are put on hold for 30 minutes when the customer goes to pay. If nobody pays, the order expires and they go back on sale.

---

## 🛠 Installation

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/raaga-artspace.git
cd raaga-artspace
npm install
```

### 2. Settings
Copy `.env.example` to `.env` and fill it in. Each setting is explained there.
```bash
cp .env.example .env
```

### 3. Create the Database
```bash
npx prisma migrate deploy
npx prisma db seed
```
The seed adds sample artworks and an admin account (`admin@raagaartspace.com` / `admin123`). **Change that password, or delete the account, before the site goes live.**

#### Updating a database that already exists
Back it up first. If it was made with `prisma db push`, tell Prisma once that the first migration is already there:
```bash
npx prisma migrate resolve --applied 20261224175410_init
```
Then run `npx prisma migrate deploy`. Existing orders are kept.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

To run the shop and the admin as two websites, use `npm run dev:shop` ([localhost:3000](http://localhost:3000)) and `npm run dev:admin` ([localhost:3001](http://localhost:3001)). Browsers share logins between ports of `localhost`, so only there are you logged in to both at once.

---

## 🏬 Two websites

The shop and the admin can each have their own address, for example `yourshop.com` and `admin.yourshop.com`. Both are made from this repository and use the same database. Which pages and actions belong to which website is in `src/lib/site-routes.ts`; the rest gives "not found".

Without these settings, one website does both.

| Setting | Shop project | Admin project |
|---|---|---|
| `SITE` | `shop` | `admin` |
| `SHOP_URL` | address of the shop | the same |
| `ADMIN_URL` | address of the admin | the same |
| `NEXTAUTH_URL` | address of the shop | address of the admin |
| `NEXTAUTH_SECRET` | keep the current one | **a new one** |
| `DATABASE_URL` and all other settings | keep | copy (Google login is not needed) |

1. In Vercel, add a second project from this repository, with the settings of the admin project. Add its address under Domains.
2. Deploy it, and check that you can log in there.
3. Only then add `SITE`, `SHOP_URL` and `ADMIN_URL` to the shop project and deploy it again. From then on `/admin` and `/dashboard` are gone from the shop.

Keep the Razorpay webhook and the Google login on the address of the shop. Both projects update the database before they go online; that is safe, also at the same time.

To go back to one website, remove `SITE` from the shop project and deploy it again.

---

## 💳 Razorpay

1. In the Razorpay Dashboard, switch to **Test Mode**, create API keys and put them in `.env`.
2. Restart the server and place an order with one of [Razorpay's test cards or UPI IDs](https://razorpay.com/docs/payments/payments/test-card-details/).
3. On the live site, add a webhook for `https://YOUR-SITE/api/webhooks/razorpay` with the events `payment.authorized`, `payment.captured`, `order.paid`, `refund.processed` and `refund.failed`. It makes sure an order is confirmed even if the customer closes the page straight after paying.
4. When everything works, repeat steps 1 and 3 in **Live Mode**.

---

## 🌿 Raaga Artspace
*Art that calms the mind and soothes the soul 🌀🌿🤍*

## 📜 License
MIT License
