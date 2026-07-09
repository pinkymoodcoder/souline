const { getUser, json } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'GET') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const user = await getUser(token);
    return json(200, {
      ok: true,
      user,
      account: {
        name: user.user_metadata?.name || user.email,
        email: user.email,
        business: user.user_metadata?.business || '',
      },
    });
  } catch (error) {
    console.error(error);
    return json(401, { error: error.message || 'Could not restore your session.' });
  }
};
