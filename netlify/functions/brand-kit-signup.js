const { json, signIn, signUp } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const { name, email, business, password, redirectTo } = JSON.parse(event.body || '{}');
    if (!name || !email || !business || !password) {
      return json(400, { error: 'Name, email, business, and password are required.' });
    }

    const signup = await signUp({ name, email, business, password, redirectTo });
    let session = signup.session || (signup.access_token ? signup : null);

    if (!session) {
      try {
        session = await signIn({ email, password });
      } catch {
        return json(202, {
          ok: true,
          requiresConfirmation: true,
          message: 'Account created. Please confirm your email before logging in.',
        });
      }
    }

    return json(200, {
      ok: true,
      session: {
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
        user: session.user,
      },
      account: {
        name,
        email,
        business,
      },
    });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not create your account.' });
  }
};
