import cookieParser from 'cookie-parser';
import express from 'express';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRouter } from './routes/auth.routes.js';
import { healthRouter } from './routes/health.routes.js';

// app.js builds the app and index.js starts it.
// Keeping them apart lets the tests use the app without opening a port.
export const app = express();

app.use(express.json()); // turns JSON sent by the browser into req.body
app.use(cookieParser()); // turns the Cookie header into req.cookies

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);

// These go last: they only run when nothing above has answered.
app.use(notFound);
app.use(errorHandler);
