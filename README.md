# CashGrid

A paper-trading app: practise buying and selling stocks with virtual money and simulated prices. Built with MongoDB, Express, React and Node.js.

**Status:** early development. People can sign up, search stocks, keep a watchlist, follow live simulated prices and charts, and buy and sell with virtual cash.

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

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the client and the server together |
| `npm test` | Runs all tests. They use a temporary database, never yours. The first run downloads MongoDB. |
| `npm run build` | Builds the client for deployment |
| `npm start` | Starts only the server |

## Folders

```
client/   React app: pages, components, context, hooks, and calls to the backend
server/   Express app: routes, controllers, services, models, middleware and settings
```

## Deployment

`render.yaml` describes the site for [Render](https://render.com). Render builds the client, and Express serves it together with the API, so the app has one address. Each change on `main` goes online after its tests pass.

`MONGODB_URI` is entered in Render, never in the code. Render creates `JWT_SECRET` itself.

Charts use [Lightweight Charts](https://github.com/tradingview/lightweight-charts) by TradingView.

CashGrid is a learning project. It is not a broker and no real money is involved.
