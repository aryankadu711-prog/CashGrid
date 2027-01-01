# CashGrid

A paper-trading app: practise buying and selling stocks with virtual money and live simulated prices. Built with MongoDB, Express, React and Node.js.

**Live site:** https://cashgrid.onrender.com (the first visit can take about a minute, because the free server sleeps when nobody is using it)

![A stock page with its live price, a Buy button and a price chart](docs/screenshots/stock.png)

| Dashboard | Holdings |
| --- | --- |
| ![The dashboard with the account value, a list of stocks and a price chart](docs/screenshots/dashboard.png) | ![The holdings page with profit and loss](docs/screenshots/holdings.png) |

## What it does

- **Accounts:** sign up and log in, with ₹1,00,000 of virtual cash to start.
- **NSE and BSE:** a section for each exchange, with its own simulated prices. Shares bought on one can be sold on the other.
- **Trading:** buy and sell, with profit or loss and order history.
- **Orders at your price:** limit, stop-loss and target orders wait on the server and go through when the price gets there.
- **Price alerts (Pro):** a message when a stock reaches the price you chose, and a count on the bell if you were away.
- **Portfolio:** your best and worst stocks, and how your money is split between sectors.
- **Analytics:** your total value day by day, and how your sales turned out.
- **Account:** badges to win, a download of all your orders, and a fresh start whenever you want one.
- **Harshad, the chatbot:** answers questions about prices on any day, your trades and how the site works. Built from rules that look everything up in the database, without an outside AI service.
- **CashGrid Pro:** price alerts, price bands and RSI on charts, an overall trading report and a bigger fresh start, with a free week and monthly or yearly plans that renew until you cancel. Payments are practice: a dummy card or UPI code, or Razorpay’s test mode once its keys are set. No real money is taken.
- **Live prices:** the server sends new simulated prices every 3 seconds.
- **Compare:** two or three stocks on one chart, as growth over a month to five years.
- **Stocks:** search, five watchlists you can name, and a line or candle price chart for each stock.

## How it works

```mermaid
flowchart LR
  B["Browser<br/>React"] -- "requests: /api" --> S["Server<br/>Express"]
  S -- "live prices: Socket.IO" --> B
  S <--> D[("Database<br/>MongoDB")]
```

A few decisions worth knowing about:

- **Trades use database transactions.** Cash, holdings and the order record change together or not at all. Tests send several orders at the same moment to check that nobody can overspend or sell the same shares twice.
- **The server decides the price and the user.** The browser only sends which stock, which exchange, buy or sell, and how many.
- **Money is stored in paise as whole numbers,** because decimals like 0.1 + 0.2 don't add up exactly in JavaScript.
- **Only the NSE price is stored.** The BSE price is worked out from it, so both exchanges share one price history.
- **Logins use a signed `httpOnly` cookie,** which JavaScript on the page can't read. Passwords are stored as bcrypt hashes.
- **Payments are checked on the server.** Card details go straight to Razorpay. The server checks the signature of each payment, asks Razorpay about the plan, and refuses keys that could take real money.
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

`frontend` and `backend` are two separate Node.js projects. Each has its own `package.json`, and you run each one in its own terminal.

```bash
git clone https://github.com/aryankadu711-prog/CashGrid.git
cd CashGrid
```

**Terminal 1, the backend**

```bash
cd backend
npm ci
cp .env.example .env
```

Open `backend/.env` and fill in `MONGODB_URI` and `JWT_SECRET`. The comments in the file explain where to get them. Then start the server:

```bash
npm run dev
```

**Terminal 2, the frontend**

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. The backend runs at http://localhost:4000.

`npm ci` installs the exact versions in `package-lock.json`. Use `npm install <name>` only to add a new package.

| Command | Folder | What it does |
| --- | --- | --- |
| `npm run dev` | both | Starts that part and restarts it when you save a file |
| `npm test` | both | Runs the tests. The backend uses a temporary database, never yours. Its first run downloads MongoDB. |
| `npm start` | `backend` | Starts the server without watching for changes |
| `npm run build` | `frontend` | Builds the pages for deployment |

## Folders

```
backend/
  server.js       Starts here: connects to the database, then starts the app
  .env            Your secrets (never committed)
  src/
    app.js        Builds the Express app and connects the routes
    routes/       Which URL goes where, and what input is allowed
    middlewares/  Checks that run before a controller, such as login
    controllers/  Read the request and send the response
    services/     The rules, such as buying and selling
    models/       What each kind of data looks like
    db/           The database connection and the starter stocks
    config/       Reads the settings in .env
  tests/
frontend/
  index.html
  src/
    main.jsx      Starts here: puts React on the page
    App.jsx       Which page belongs to which URL
    pages/        One file for each page
    components/   Parts that pages are made of
    context/      Data shared by all pages: the user and live prices
    hooks/        Reusable logic, such as loading data
    lib/          Calls to the backend and money formatting
  tests/
```

## API

All addresses start with `/api`. Everything except health, sign up, login and logout needs a login.

| Request | What it does |
| --- | --- |
| `GET /health` | Says whether the server is running |
| `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout` | Start or end a session |
| `GET /auth/me` | The logged-in user and their cash |
| `GET /stocks` | All stocks with their prices |
| `GET /stocks/:symbol/history?exchange=NSE` | One stock with its past prices |
| `GET /watchlist` | The user's five watchlists with their names and symbols |
| `PATCH /watchlist/:number` | Rename a watchlist, where number is 1 to 5 |
| `PUT /watchlist/:number/:symbol`, `DELETE /watchlist/:number/:symbol` | Add or remove a stock, where number can also be `all` |
| `GET /orders`, `POST /orders` | List orders, or buy and sell, with an optional stop-loss and target |
| `GET /orders/waiting`, `POST /orders/waiting` | List orders that wait for a price, or add one |
| `DELETE /orders/waiting/:id` | Cancel a waiting order |
| `GET /holdings` | The stocks the user owns |
| `GET /alerts`, `POST /alerts` | List price alerts, or add one |
| `POST /alerts/seen` | Mark the alerts that went off as seen |
| `DELETE /alerts/:id` | Delete an alert |
| `GET /analytics` | The user's total value over time and the profit of each sale |
| `GET /account`, `PATCH /account` | Badges and member details, or a new name |
| `POST /account/password` | Change the password, which logs out all other devices |
| `POST /account/start-again` | Delete all orders and stocks, and go back to ₹1,00,000 |
| `GET /account/tradebook` | All trades as an Excel file: a summary, each stock’s result and every order |

## Deployment

`render.yaml` describes the site for [Render](https://render.com). Render builds the frontend, and Express serves it together with the API, so the app has one address. Each change on `main` goes online after its tests pass.

`MONGODB_URI` is entered in Render, never in the code. Render creates `JWT_SECRET` itself.

---

CashGrid is a learning project. It is not a broker, prices are simulated, and no real money is involved.
