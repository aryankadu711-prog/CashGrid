import { answer } from '../services/chat/chat.service.js';

export async function askHarshad(req, res) {
  res.json(await answer(req.user, req.body));
}
