const { json, signIn } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const { email, password } = JSON.parse(event.body || '{}');
    if (!email || !password) {
      return json(400, { error: 'Email and password are required.' });
    }

    const session = await signIn({ email, password });
    return json(200, {
      ok: true,
      session: {
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
        user: session.user,
      },
      account: {
        name: session.user?.user_metadata?.name || email,
        email,
        business: session.user?.user_metadata?.business || '',
      },
    });
  } catch (error) {
    console.error(error);
    return json(401, { error: error.message || 'Could not log in.' });
  }
};
