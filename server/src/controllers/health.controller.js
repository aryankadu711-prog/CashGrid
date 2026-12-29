// A controller reads the request (req) and sends the response (res).
export function getHealth(req, res) {
  res.json({ status: 'ok', message: 'Hello from the CashGrid server' });
}
