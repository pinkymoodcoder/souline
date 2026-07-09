const GRAPH_ROOT = 'https://graph.microsoft.com/v1.0';

const config = {
  tenantId: process.env.MICROSOFT_TENANT_ID,
  clientId: process.env.MICROSOFT_CLIENT_ID,
  clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
  userId: process.env.MICROSOFT_USER_ID,
  timezone: process.env.BOOKING_TIMEZONE,
  workStart: process.env.BOOKING_WORK_START,
  workEnd: process.env.BOOKING_WORK_END,
  sessionMinutes: Number(process.env.SESSION_MINUTES || 90),
  bufferMinutes: Number(process.env.BUFFER_MINUTES || 30),
  minNoticeHours: Number(process.env.MIN_NOTICE_HOURS || 24),
  maxMeetingsPerDay: Number(process.env.MAX_MEETINGS_PER_DAY || 5),
  daysToShow: Number(process.env.BOOKING_DAYS_TO_SHOW || 2),
  revolutPaymentLink: process.env.REVOLUT_PAYMENT_LINK || '',
  teamsBookingWebhookUrl: process.env.TEAMS_BOOKING_WEBHOOK_URL || '',
};

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

function requireConfig() {
  const missing = ['tenantId', 'clientId', 'clientSecret', 'userId', 'timezone', 'workStart', 'workEnd', 'revolutPaymentLink'].filter(key => !config[key]);
  if (missing.length) {
    throw new Error(`Missing booking configuration: ${missing.join(', ')}`);
  }
}

async function getAccessToken() {
  requireConfig();
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    scope: 'https://graph.microsoft.com/.default',
    grant_type: 'client_credentials',
  });

  const response = await fetch(`https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Microsoft token request failed: ${response.status} ${text}`);
  }

  return (await response.json()).access_token;
}

async function graphFetch(path, options = {}) {
  const token = await getAccessToken();
  const response = await fetch(`${GRAPH_ROOT}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'outlook.timezone="UTC"',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Microsoft Graph request failed: ${response.status} ${text}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

function parseTime(value) {
  const [hour, minute] = value.split(':').map(Number);
  return { hour, minute };
}

function getZonedParts(date, timezone = config.timezone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function zonedDateToUtc(year, month, day, hour, minute, timezone = config.timezone) {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const parts = getZonedParts(utcGuess, timezone);
  const localAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const offset = localAsUtc - utcGuess.getTime();
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0) - offset);
}

function dateKeyFromDate(date, timezone = config.timezone) {
  const parts = getZonedParts(date, timezone);
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function addDaysToKey(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return date.toISOString().slice(0, 10);
}

function isWeekday(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
  return dayOfWeek >= 1 && dayOfWeek <= 5;
}

function parseGraphDate(value) {
  if (!value) return null;
  return new Date(value.endsWith('Z') ? value : `${value}Z`);
}

async function getEventsForDay(dateKey) {
  requireConfig();
  const { hour: startHour, minute: startMinute } = parseTime(config.workStart);
  const { hour: endHour, minute: endMinute } = parseTime(config.workEnd);
  const [year, month, day] = dateKey.split('-').map(Number);
  const start = zonedDateToUtc(year, month, day, startHour, startMinute);
  const end = zonedDateToUtc(year, month, day, endHour, endMinute);
  const params = new URLSearchParams({
    startDateTime: start.toISOString(),
    endDateTime: end.toISOString(),
    $select: 'subject,start,end,isCancelled,showAs,isAllDay',
    $top: '100',
  });

  const data = await graphFetch(`/users/${encodeURIComponent(config.userId)}/calendarView?${params.toString()}`);
  return (data.value || []).filter(event => !event.isCancelled && !event.isAllDay);
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

function buildSlotsForDay(dateKey, events) {
  requireConfig();
  if (events.length >= config.maxMeetingsPerDay) return [];

  const { hour: startHour, minute: startMinute } = parseTime(config.workStart);
  const { hour: endHour, minute: endMinute } = parseTime(config.workEnd);
  const [year, month, day] = dateKey.split('-').map(Number);
  const workStart = zonedDateToUtc(year, month, day, startHour, startMinute);
  const workEnd = zonedDateToUtc(year, month, day, endHour, endMinute);
  const earliest = new Date(Date.now() + config.minNoticeHours * 60 * 60 * 1000);
  const busy = events.map(event => ({
    start: new Date(parseGraphDate(event.start.dateTime).getTime() - config.bufferMinutes * 60 * 1000),
    end: new Date(parseGraphDate(event.end.dateTime).getTime() + config.bufferMinutes * 60 * 1000),
  }));

  const slots = [];
  for (let cursor = new Date(workStart); cursor < workEnd; cursor = new Date(cursor.getTime() + 30 * 60 * 1000)) {
    const slotStart = new Date(cursor);
    const slotEnd = new Date(slotStart.getTime() + config.sessionMinutes * 60 * 1000);
    if (slotStart < earliest || slotEnd > workEnd) continue;
    if (busy.some(block => overlaps(slotStart, slotEnd, block.start, block.end))) continue;
    slots.push({
      date: dateKey,
      start: slotStart.toISOString(),
      end: slotEnd.toISOString(),
      label: formatSlot(slotStart, slotEnd),
    });
  }
  return slots;
}

function formatSlot(start, end) {
  const dateFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.timezone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return `${dateFormatter.format(start)}, ${timeFormatter.format(start)}-${timeFormatter.format(end)}`;
}

async function getAvailableDays() {
  requireConfig();
  const results = [];
  let dateKey = dateKeyFromDate(new Date(Date.now() + config.minNoticeHours * 60 * 60 * 1000));
  let attempts = 0;

  while (results.length < config.daysToShow && attempts < 21) {
    if (isWeekday(dateKey)) {
      const events = await getEventsForDay(dateKey);
      const slots = buildSlotsForDay(dateKey, events);
      if (slots.length) results.push({ date: dateKey, slots });
    }
    dateKey = addDaysToKey(dateKey, 1);
    attempts += 1;
  }

  return results;
}

async function isSlotAvailable(startIso, endIso) {
  requireConfig();
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (!startIso || !endIso || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
  if (end.getTime() - start.getTime() !== config.sessionMinutes * 60 * 1000) return false;
  if (start < new Date(Date.now() + config.minNoticeHours * 60 * 60 * 1000)) return false;

  const dateKey = dateKeyFromDate(start);
  if (!isWeekday(dateKey)) return false;
  const events = await getEventsForDay(dateKey);
  return buildSlotsForDay(dateKey, events).some(slot => slot.start === startIso && slot.end === endIso);
}

async function createTeamsEvent(booking) {
  requireConfig();
  const paymentLink = config.revolutPaymentLink;

  const event = {
    subject: `Brand Clarity Consultation - ${booking.name}`,
    body: {
      contentType: 'HTML',
      content: `
        <p>Hello,</p>
        <p>Thank you for booking your 90-minute Brand Clarity Consultation with Souline.</p>
        <p>To secure your booking, please complete your payment of &euro;89 within the next 3 hours using the link below:</p>
        <p><a href="${paymentLink}">${paymentLink}</a></p>
        <p>As availability is limited, bookings that remain unpaid after 3 hours will be automatically cancelled and the time slot will be released.</p>
        <p>Once your payment is received, your session will be fully confirmed.</p>
        <p>I look forward to helping you gain clarity on your brand, uncover new opportunities, and define a stronger direction for your business.</p>
        <p>Warm regards,</p>
        <p>Ana Rusu<br>Founder, Souline</p>
        <hr>
        <p><strong>Business:</strong> ${escapeHtml(booking.business || 'Not provided')}</p>
        <p><strong>Website or Instagram:</strong> ${escapeHtml(booking.link || 'Not provided')}</p>
        <p><strong>Current challenge:</strong><br>${escapeHtml(booking.challenge || '')}</p>
        <p><strong>Successful session outcome:</strong><br>${escapeHtml(booking.success || '')}</p>
      `,
    },
    start: { dateTime: booking.start, timeZone: 'UTC' },
    end: { dateTime: booking.end, timeZone: 'UTC' },
    attendees: [
      {
        emailAddress: { address: booking.email, name: booking.name },
        type: 'required',
      },
    ],
    isOnlineMeeting: true,
    onlineMeetingProvider: 'teamsForBusiness',
  };

  return graphFetch(`/users/${encodeURIComponent(config.userId)}/events`, {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

async function notifyTeamsBooking(booking, eventResult) {
  if (!config.teamsBookingWebhookUrl) return;

  const card = {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        contentUrl: null,
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            {
              type: 'TextBlock',
              text: 'New Souline consultation booking',
              weight: 'Bolder',
              size: 'Large',
              wrap: true,
            },
            {
              type: 'FactSet',
              facts: [
                { title: 'Name', value: booking.name || 'Not provided' },
                { title: 'Email', value: booking.email || 'Not provided' },
                { title: 'Business', value: booking.business || 'Not provided' },
                { title: 'Website / Instagram', value: booking.link || 'Not provided' },
                { title: 'Slot', value: formatSlot(new Date(booking.start), new Date(booking.end)) },
                { title: 'Payment status', value: 'Pending - check Revolut within 3 hours' },
              ],
            },
          ],
          actions: [
            {
              type: 'Action.OpenUrl',
              title: 'Open Teams meeting',
              url: eventResult.onlineMeeting?.joinUrl || 'https://teams.microsoft.com',
            },
          ],
        },
      },
    ],
  };

  try {
    const response = await fetch(config.teamsBookingWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(card),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`Teams booking webhook failed: ${response.status} ${text}`);
    }
  } catch (error) {
    console.error('Teams booking webhook failed:', error);
  }
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"]/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  }[char]));
}

module.exports = {
  config,
  createTeamsEvent,
  getAvailableDays,
  isSlotAvailable,
  json,
  notifyTeamsBooking,
};
