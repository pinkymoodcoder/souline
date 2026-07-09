function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  };
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"]/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  }[char]));
}

async function getAccessToken() {
  const tenantId = process.env.MICROSOFT_TENANT_ID;
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;

  if (!tenantId || !clientId || !clientSecret) {
    throw new Error('Missing Microsoft email configuration.');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: 'https://graph.microsoft.com/.default',
    grant_type: 'client_credentials',
  });

  const response = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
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

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const sender = process.env.MICROSOFT_USER_ID;
    if (!sender) throw new Error('Missing MICROSOFT_USER_ID.');

    const { name, email, dashboardUrl } = JSON.parse(event.body || '{}');
    if (!email || !dashboardUrl) {
      return json(400, { error: 'Missing email or dashboard URL.' });
    }

    const token = await getAccessToken();
    const safeName = escapeHtml(name || 'there');
    const safeUrl = escapeHtml(dashboardUrl);
    const message = {
      message: {
        subject: 'Welcome to your Souline Brand Soul Kit',
        body: {
          contentType: 'HTML',
          content: `
            <p>Hello ${safeName},</p>
            <p>Welcome to your Souline Brand Soul Kit workspace.</p>
            <p>You can return to your dashboard anytime using this link:</p>
            <p><a href="${safeUrl}">${safeUrl}</a></p>
            <p>Your first free template is Brand Purpose. Start there, take your time, and let the clarity build one answer at a time.</p>
            <p>Warm regards,</p>
            <p>Ana Rusu<br>Founder, Souline</p>
          `,
        },
        toRecipients: [
          {
            emailAddress: { address: email, name: name || email },
          },
        ],
      },
      saveToSentItems: true,
    };

    const response = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Microsoft welcome email failed: ${response.status} ${text}`);
    }

    return json(200, { ok: true });
  } catch (error) {
    console.error(error);
    return json(500, { error: 'Could not send the welcome email.' });
  }
};
