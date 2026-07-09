const { getAvailableDays, json } = require('./lib/booking');

exports.handler = async event => {
  if (event.httpMethod !== 'GET') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    return json(200, { days: await getAvailableDays() });
  } catch (error) {
    console.error(error);
    return json(500, { error: 'Could not load available consultation slots.' });
  }
};
