const { required, baseUrl } = require('../_lib');
module.exports = (req, res) => {
  try {
    required('DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'SESSION_SECRET');
    const params = new URLSearchParams({ client_id: process.env.DISCORD_CLIENT_ID, response_type: 'code', redirect_uri: `${baseUrl()}/api/auth/callback`, scope: 'identify guilds', prompt: 'consent' });
    res.writeHead(302, { Location: `https://discord.com/oauth2/authorize?${params}` });
    res.end();
  } catch (error) { res.status(500).send('OAuth is not configured.'); }
};
