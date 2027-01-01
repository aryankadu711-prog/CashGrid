import * as analyticsService from '../services/analytics.service.js';

export async function getAnalytics(req, res) {
  res.json(await analyticsService.getAnalytics(req.user.id));
}
