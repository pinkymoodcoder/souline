const { json, loadTargetAudience } = require('./lib/supabase');

exports.handler = async event => {
  if (event.httpMethod !== 'GET') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { row } = await loadTargetAudience(token);
    return json(200, {
      targetAudience: row
        ? {
            answers: row.answers || {},
            statements: row.statements || [],
            chosenStatement: row.chosen_statement || null,
            chosenText: row.chosen_text || null,
            chosenAnswers: row.chosen_answers || {},
            updatedAt: row.updated_at,
          }
        : null,
    });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not load your Target Audience work.' });
  }
};
