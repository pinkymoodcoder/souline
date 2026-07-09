const { json, saveVisionMission } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { visionMission } = JSON.parse(event.body || '{}');
    if (!visionMission) {
      return json(400, { error: 'Missing Vision & Mission data.' });
    }

    const { row } = await saveVisionMission(token, visionMission);
    return json(200, { ok: true, row });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not save your Vision & Mission work.' });
  }
};
