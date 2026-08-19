const crypto = require('crypto');

const required = (...names) => names.forEach((name) => { if (!process.env[name]) throw new Error(`Missing environment variable: ${name}`); });
const baseUrl = () => (process.env.PUBLIC_BASE_URL || 'https://chopperhub.vercel.app').replace(/\/$/, '');

function json(res, status, payload) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.end(JSON.stringify(payload));
}
function cookieOptions() { return 'Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800'; }
function sign(value) { return crypto.createHmac('sha256', process.env.SESSION_SECRET).update(value).digest('base64url'); }
function makeSession(userId) { const value = `${userId}.${Date.now()}`; return `${value}.${sign(value)}`; }
function readSession(req) {
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((part) => { const i = part.indexOf('='); return [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1))]; }));
  const token = cookies.ch_session;
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null; const expected = sign(`${parts[0]}.${parts[1]}`); if (parts[2].length !== expected.length || !crypto.timingSafeEqual(Buffer.from(parts[2]), Buffer.from(expected))) return null;
  if (Date.now() - Number(parts[1]) > 604800000) return null;
  return parts[0];
}
async function supabase(path, options = {}) {
  required('SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY');
  const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${path}`, { ...options, headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: options.prefer || 'return=representation', ...(options.headers || {}) } });
  if (!response.ok) throw new Error(`Supabase request failed: ${response.status} ${await response.text()}`);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
async function discord(path, options = {}) {
  const response = await fetch(`https://discord.com/api/v10${path}`, { ...options, headers: { Authorization: `Bearer ${process.env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json', ...(options.headers || {}) } });
  if (!response.ok) throw new Error(`Discord request failed: ${response.status} ${await response.text()}`);
  return response.json();
}
module.exports = { required, baseUrl, json, cookieOptions, sign, makeSession, readSession, supabase, discord };
