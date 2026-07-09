const { json, loadVisionMission } = require('./lib/supabase');

function mapRow(row) {
  if (!row) return null;
  return {
    answers: row.answers || {},
    statements: row.statements || [],
    chosenStatement: row.chosen_statement || null,
    chosenText: row.chosen_text || '',
    chosenAnswers: row.chosen_answers || {},
    updatedAt: row.updated_at || null,
  };
}

exports.handler = async event => {
  if (event.httpMethod !== 'GET') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { row } = await loadVisionMission(token);
    return json(200, { ok: true, visionMission: mapRow(row) });
  } catch (error) {
    console.error(error);
    return json(401, { error: error.message || 'Could not load your Vision & Mission work.' });
  }
};
