const { json, readJson, summarize } = require("./_shared");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const { answers = {} } = readJson(event);
  const people = summarize(answers.audience, "the people you are here to serve");
  const belief = summarize(answers.belief, "a better way is possible");
  const after = summarize(answers.afterFeeling, "clearer, more confident, and deeply supported");
  const impact = summarize(
    answers.fiveYearImpact || answers.worldImpact,
    "meaningful change that lasts beyond the first interaction"
  );
  const why = summarize(
    answers.beliefWhy || answers.importance,
    "this work matters too much to stay undefined"
  );

  return json(200, {
    statements: [
      {
        style: "Clear Strategic",
        text: `Our purpose is to help ${people} move from uncertainty into ${after} by building from the belief that ${belief}. We exist to create ${impact}.`,
      },
      {
        style: "Emotional",
        text: `This brand exists because ${why}. It is here for ${people}, offering a path toward ${after} and turning personal care into ${impact}.`,
      },
      {
        style: "Visionary",
        text: `We are building a future where ${people} no longer have to settle for what feels incomplete. Guided by the belief that ${belief}, our purpose is to create ${impact}.`,
      },
    ],
  });
};
