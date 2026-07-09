const { config, createTeamsEvent, isSlotAvailable, json, notifyTeamsBooking } = require('./lib/booking');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const booking = JSON.parse(event.body || '{}');
    const required = ['name', 'email', 'challenge', 'success', 'start', 'end'];
    const missing = required.filter(field => !booking[field]);
    if (missing.length) {
      return json(400, { error: `Missing required fields: ${missing.join(', ')}` });
    }

    const available = await isSlotAvailable(booking.start, booking.end);
    if (!available) {
      return json(409, { error: 'That time is no longer available. Please choose another slot.' });
    }

    const eventResult = await createTeamsEvent(booking);
    await notifyTeamsBooking(booking, eventResult);
    return json(200, {
      ok: true,
      paymentLink: config.revolutPaymentLink,
      teamsLink: eventResult.onlineMeeting?.joinUrl || '',
      eventId: eventResult.id,
    });
  } catch (error) {
    console.error(error);
    return json(500, { error: 'Could not book the consultation.' });
  }
};
