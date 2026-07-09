const { json, saveTargetAudience } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { targetAudience } = JSON.parse(event.body || '{}');
    if (!targetAudience) {
      return json(400, { error: 'Missing Target Audience data.' });
    }

    const { row } = await saveTargetAudience(token, targetAudience);
    return json(200, { ok: true, row });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not save your Target Audience work.' });
  }
};
