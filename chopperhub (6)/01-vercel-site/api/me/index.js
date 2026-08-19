const { json, readSession, supabase } = require('../_lib');
module.exports = async (req, res) => {
  try { const id = readSession(req); if (!id) return json(res, 200, { authenticated: false }); const rows = await supabase(`users?select=username,hit_count,webhook_url& id=eq.${encodeURIComponent(id)}&limit=1`.replace('webhook_url','hit_count'), { method: 'GET' }); if (!rows[0]) return json(res, 200, { authenticated: false }); return json(res, 200, { authenticated: true, username: rows[0].username, hit_count: rows[0].hit_count || 0 }); } catch (error) { console.error(error); return json(res, 500, { error: 'Unable to load account.' }); }
};
