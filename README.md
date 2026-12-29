# CashGrid

A paper-trading app: practise buying and selling stocks with virtual money and live simulated prices. Built with MongoDB, Express, React and Node.js.

**Live site:** https://cashgrid.onrender.com (the first visit can take about a minute, because the free server sleeps when nobody is using it)

![A stock page with its live price, a Buy button and a price chart](docs/screenshots/stock.png)

| Dashboard | Holdings |
| --- | --- |
| ![The dashboard with a watchlist and all stocks](docs/screenshots/dashboard.png) | ![The holdings page with profit and loss](docs/screenshots/holdings.png) |

## What it does

- **Accounts:** sign up and log in, with ₹1,00,000 of virtual cash to start.
- **Trading:** buy and sell, with holdings, profit or loss, and order history.
- **Live prices:** the server sends new simulated prices every 3 seconds.
- **Stocks:** search, a personal watchlist, and a price chart for each stock.

## How it works

```mermaid
flowchart LR
  B["Browser<br/>React"] -- "requests: /api" --> S["Server<br/>Express"]
  S -- "live prices: Socket.IO" --> B
  S <--> D[("Database<br/>MongoDB")]
```

A few decisions worth knowing about:

- **Trades use database transactions.** Cash, holdings and the order record change together or not at all. Tests send several orders at the same moment to check that nobody can overspend or sell the same shares twice.
- **The server decides the price and the user.** The browser only sends which stock, buy or sell, and how many.
- **Money is stored in paise as whole numbers,** because decimals like 0.1 + 0.2 don't add up exactly in JavaScript.
- **Logins use a signed `httpOnly` cookie,** which JavaScript on the page can't read. Passwords are stored as bcrypt hashes.
- **Prices rest when nobody is connected,** which saves work for the free database.

## Built with

| Part | Tools |
| --- | --- |
| Frontend | React, React Router, Vite, Tailwind CSS, [Lightweight Charts](https://github.com/tradingview/lightweight-charts) by TradingView |
| Backend | Node.js, Express, Socket.IO, Zod |
| Database | MongoDB with Mongoose |
| Tests | Vitest, Testing Library, Supertest, GitHub Actions |
| Hosting | Render and MongoDB Atlas |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.22 or newer (26 recommended) and a MongoDB database, such as a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/aryankadu711-prog/CashGrid.git
cd CashGrid
npm ci
cp server/.env.example server/.env
```

`npm ci` installs the exact versions in `package-lock.json`. Use `npm install <name>` only to add a new package.

Open `server/.env` and fill in `MONGODB_URI` and `JWT_SECRET`. The comments in the file explain where to get them. Then start the app:

```bash
npm run dev
```

Open http://localhost:5173. The server runs at http://localhost:4000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the client and the server together |
| `npm test` | Runs all tests. They use a temporary database, never yours. The first run downloads MongoDB. |
| `npm run build` | Builds the client for deployment |
| `npm start` | Starts only the server |

## Folders

```
client/src/
  pages/        One file for each page
  components/   Parts that pages are made of
  context/      Data shared by all pages: the user and live prices
  hooks/        Reusable logic, such as loading data
  lib/          Calls to the backend and money formatting
server/src/
  routes/       Which URL goes where, and what input is allowed
  controllers/  Read the request and send the response
  services/     The rules, such as buying and selling
  models/       What each kind of data looks like
  middleware/   Login check, input check and errors
  live/         Sends live prices
```

## API

All addresses start with `/api`. Everything except health, sign up, login and logout needs a login.

| Request | What it does |
| --- | --- |
| `GET /health` | Says whether the server is running |
| `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout` | Start or end a session |
| `GET /auth/me` | The logged-in user and their cash |
| `GET /stocks` | All stocks with their prices |
| `GET /stocks/:symbol/history` | One stock with its past prices |
| `GET /watchlist` | The symbols in the user's watchlist |
| `PUT /watchlist/:symbol`, `DELETE /watchlist/:symbol` | Add or remove a stock |
| `GET /orders`, `POST /orders` | List orders, or buy and sell |
| `GET /holdings` | The stocks the user owns |

## Deployment

`render.yaml` describes the site for [Render](https://render.com). Render builds the client, and Express serves it together with the API, so the app has one address. Each change on `main` goes online after its tests pass.

`MONGODB_URI` is entered in Render, never in the code. Render creates `JWT_SECRET` itself.

---

CashGrid is a learning project. It is not a broker, prices are simulated, and no real money is involved.
