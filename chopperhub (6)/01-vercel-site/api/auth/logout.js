module.exports = (req, res) => { res.setHeader('Set-Cookie', 'ch_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'); res.redirect('/'); };
