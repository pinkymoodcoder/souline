function normalizeSupabaseUrl(value) {
  return String(value || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '')
    .replace(/\/auth\/v1$/i, '');
}

const config = {
  url: normalizeSupabaseUrl(process.env.SUPABASE_URL),
  anonKey: process.env.SUPABASE_ANON_KEY || '',
};

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  };
}

function requireSupabase() {
  const missing = ['url', 'anonKey'].filter(key => !config[key]);
  if (missing.length) {
    throw new Error(`Missing Supabase configuration: ${missing.join(', ')}`);
  }
}

async function supabaseFetch(path, options = {}) {
  requireSupabase();
  const response = await fetch(`${config.url}${path}`, {
    ...options,
    headers: {
      apikey: config.anonKey,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(data?.msg || data?.message || data?.error_description || data?.error || `Supabase request failed: ${response.status}`);
  }
  return data;
}

async function signUp({ email, password, name, business, redirectTo }) {
  const path = redirectTo ? `/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}` : '/auth/v1/signup';
  return supabaseFetch(path, {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      data: { name, business },
    }),
  });
}

async function signIn({ email, password }) {
  return supabaseFetch('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

async function getUser(accessToken) {
  if (!accessToken) throw new Error('Missing account session.');
  const data = await supabaseFetch('/auth/v1/user', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!data?.id) throw new Error('Could not verify account session.');
  return data;
}

async function loadPurpose(accessToken) {
  const user = await getUser(accessToken);
  const rows = await supabaseFetch(`/rest/v1/brand_purpose_work?select=*&user_id=eq.${encodeURIComponent(user.id)}&limit=1`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return { user, row: rows?.[0] || null };
}

async function savePurpose(accessToken, purpose) {
  const user = await getUser(accessToken);
  const rows = await supabaseFetch('/rest/v1/brand_purpose_work?on_conflict=user_id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      user_id: user.id,
      answers: purpose.answers || {},
      statements: purpose.statements || [],
      chosen_statement: purpose.chosenStatement || null,
      chosen_text: purpose.chosenText || null,
      chosen_answers: purpose.chosenAnswers || {},
      updated_at: new Date().toISOString(),
    }),
  });
  return { user, row: rows?.[0] || null };
}

async function loadVisionMission(accessToken) {
  const user = await getUser(accessToken);
  const rows = await supabaseFetch(`/rest/v1/brand_vision_mission_work?select=*&user_id=eq.${encodeURIComponent(user.id)}&limit=1`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return { user, row: rows?.[0] || null };
}

async function saveVisionMission(accessToken, visionMission) {
  const user = await getUser(accessToken);
  const rows = await supabaseFetch('/rest/v1/brand_vision_mission_work?on_conflict=user_id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      user_id: user.id,
      answers: visionMission.answers || {},
      statements: visionMission.statements || [],
      chosen_statement: visionMission.chosenStatement || null,
      chosen_text: visionMission.chosenText || null,
      chosen_answers: visionMission.chosenAnswers || {},
      updated_at: new Date().toISOString(),
    }),
  });
  return { user, row: rows?.[0] || null };
}

async function loadTargetAudience(accessToken) {
  const user = await getUser(accessToken);
  const rows = await supabaseFetch(`/rest/v1/brand_target_audience_work?select=*&user_id=eq.${encodeURIComponent(user.id)}&limit=1`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return { user, row: rows?.[0] || null };
}

async function saveTargetAudience(accessToken, targetAudience) {
  const user = await getUser(accessToken);
  const rows = await supabaseFetch('/rest/v1/brand_target_audience_work?on_conflict=user_id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      user_id: user.id,
      answers: targetAudience.answers || {},
      statements: targetAudience.statements || [],
      chosen_statement: targetAudience.chosenStatement || null,
      chosen_text: targetAudience.chosenText || null,
      chosen_answers: targetAudience.chosenAnswers || {},
      updated_at: new Date().toISOString(),
    }),
  });
  return { user, row: rows?.[0] || null };
}

module.exports = {
  getUser,
  json,
  loadPurpose,
  loadVisionMission,
  loadTargetAudience,
  savePurpose,
  saveVisionMission,
  saveTargetAudience,
  signIn,
  signUp,
};
