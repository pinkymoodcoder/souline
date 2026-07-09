const { json } = require("./_shared");

exports.handler = async () => {
  return json(200, {
    ok: true,
    message: "Welcome email skipped by the recovered demo function.",
  });
};
