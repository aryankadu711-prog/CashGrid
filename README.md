# CashGrid

A paper-trading app: practise buying and selling stocks with virtual money and simulated prices. Built with MongoDB, Express, React and Node.js.

**Status:** early development. The React page and the Express server are connected. The database, accounts and trading come next.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer (26 recommended).

```bash
git clone https://github.com/aryankadu711-prog/CashGrid.git
cd CashGrid
npm install
npm run dev
```

Open http://localhost:5173. The server runs at http://localhost:4000.

The default settings work as they are. To change them, copy `server/.env.example` to `server/.env`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the client and the server together |
| `npm test` | Runs all tests |
| `npm run build` | Builds the client for deployment |

## Folders

```
client/   React app: pages, components, and calls to the backend
server/   Express app: routes, controllers, middleware and settings
```

CashGrid is a learning project. It is not a broker and no real money is involved.
