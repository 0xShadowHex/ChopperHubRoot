const { json, supabase } = require('../_lib');
module.exports = async (req, res) => {
  try {
    const token = (req.query && req.query.token) || (req.headers['x-webhook-token'] || '');
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return json(res, 404, { error: 'Not found.' });
    const result = await supabase('rpc/increment_hit', { method: 'POST', body: JSON.stringify({ p_token: token }) });
    if (!result || result === 0) return json(res, 404, { error: 'Not found.' });
    return json(res, 200, { ok: true, message: 'Hit counted.' });
  } catch (error) { console.error(error); return json(res, 500, { error: 'Unable to count hit.' }); }
};
