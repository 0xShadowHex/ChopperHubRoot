const { json, supabase } = require('../_lib');
module.exports = async (req, res) => {
  try { const rows = await supabase('users?select=username,hit_count&order=hit_count.desc,username.asc&limit=100', { method: 'GET' }); return json(res, 200, rows.map((row) => ({ username: row.username, hit_count: Number(row.hit_count || 0) }))); } catch (error) { console.error(error); return json(res, 500, { error: 'Unable to load leaderboard.' }); }
};
