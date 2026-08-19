const { required, baseUrl, json, cookieOptions, makeSession, supabase } = require('../_lib');

module.exports = async (req, res) => {
  try {
    required('DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'DISCORD_GUILD_ID', 'SESSION_SECRET', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY');
    const code = req.query && req.query.code;
    if (!code) return json(res, 400, { error: 'Missing OAuth code.' });
    const tokenResponse = await fetch('https://discord.com/api/v10/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: process.env.DISCORD_CLIENT_ID, client_secret: process.env.DISCORD_CLIENT_SECRET, grant_type: 'authorization_code', code, redirect_uri: `${baseUrl()}/api/auth/callback` }) });
    if (!tokenResponse.ok) throw new Error('Discord token exchange failed.');
    const token = await tokenResponse.json();
    const userResponse = await fetch('https://discord.com/api/v10/users/@me', { headers: { Authorization: `Bearer ${token.access_token}` } });
    const guildsResponse = await fetch('https://discord.com/api/v10/users/@me/guilds', { headers: { Authorization: `Bearer ${token.access_token}` } });
    if (!userResponse.ok || !guildsResponse.ok) throw new Error('Discord profile lookup failed.');
    const user = await userResponse.json();
    const guilds = await guildsResponse.json();
    if (!guilds.some((guild) => guild.id === process.env.DISCORD_GUILD_ID)) {
      return res.redirect(`${process.env.DISCORD_INVITE_URL || 'https://discord.gg/yourserver'}?login=required`);
    }
    await supabase('users?on_conflict=discord_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: JSON.stringify({ discord_id: user.id, username: user.global_name || user.username, avatar: user.avatar || null, updated_at: new Date().toISOString() }) });
    const rows = await supabase(`users?select=id&discord_id=eq.${encodeURIComponent(user.id)}&limit=1`);
    if (!rows[0]) throw new Error('User was not saved.');
    res.setHeader('Set-Cookie', `ch_session=${encodeURIComponent(makeSession(rows[0].id))}; ${cookieOptions()}`);
    res.redirect(baseUrl());
  } catch (error) { console.error(error); res.status(500).send('Discord login failed. Check server configuration.'); }
};
