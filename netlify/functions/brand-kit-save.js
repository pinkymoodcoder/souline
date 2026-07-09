const { json, savePurpose } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { purpose } = JSON.parse(event.body || '{}');
    if (!purpose) {
      return json(400, { error: 'Missing Brand Purpose data.' });
    }

    const { row } = await savePurpose(token, purpose);
    return json(200, { ok: true, row });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not save your Brand Purpose work.' });
  }
};
