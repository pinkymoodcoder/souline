const { json, readJson } = require("./_shared");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const body = readJson(event);
  return json(200, {
    ok: true,
    message: "Consultation request received by the recovered demo function.",
    booking: {
      slot: body.slot || body.selectedSlot || null,
      inquiry: body.inquiry || null,
    },
  });
};
