import * as proService from '../services/pro.service.js';
import { getReport } from '../services/proReport.service.js';

export async function getPro(req, res) {
  res.json(await proService.getPro(req.user.id));
}

export async function startTrial(req, res) {
  await proService.startTrial(req.user.id);
  res.json(await proService.getPro(req.user.id));
}

export async function subscribe(req, res) {
  res.status(201).json(await proService.subscribe(req.user.id, req.body.cycle));
}

export async function confirmPayment(req, res) {
  await proService.confirmPayment(req.user.id, req.body);
  res.json(await proService.getPro(req.user.id));
}

export async function cancel(req, res) {
  await proService.cancel(req.user.id);
  res.json(await proService.getPro(req.user.id));
}

export async function showReport(req, res) {
  res.json(await getReport(req.user.id));
}

export async function payPractice(req, res) {
  await proService.payPractice(req.user.id, req.body);
  res.json(await proService.getPro(req.user.id));
}

export async function renewPractice(req, res) {
  await proService.renewPractice(req.user.id);
  res.json(await proService.getPro(req.user.id));
}
