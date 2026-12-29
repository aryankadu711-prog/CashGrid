# CashGrid

A paper-trading app: practise buying and selling stocks with virtual money and simulated prices. Built with MongoDB, Express, React and Node.js.

**Status:** early development. People can sign up, log in and see their virtual cash. Trading comes next.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.22 or newer (26 recommended) and a MongoDB database, such as a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/aryankadu711-prog/CashGrid.git
cd CashGrid
npm install
cp server/.env.example server/.env
```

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

## Folders

```
client/   React app: pages, components, context, and calls to the backend
server/   Express app: routes, controllers, services, models, middleware and settings
```

CashGrid is a learning project. It is not a broker and no real money is involved.
