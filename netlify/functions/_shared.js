function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
    body: JSON.stringify(body),
  };
}

function readJson(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    return {};
  }
}

function previewDatabaseUnavailable() {
  return json(503, {
    error: "Missing Supabase configuration. The recovered repo includes demo shims only.",
  });
}

function summarize(value, fallback) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return fallback;
  return text.length > 130 ? `${text.slice(0, 130).replace(/\s+\S*$/, "")}...` : text;
}

module.exports = {
  json,
  previewDatabaseUnavailable,
  readJson,
  summarize,
};
