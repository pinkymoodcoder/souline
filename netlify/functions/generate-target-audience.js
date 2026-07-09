function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  };
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function compactWork(work = {}) {
  return {
    chosenText: cleanText(work.chosenText),
    chosenStatement: cleanText(work.chosenStatement),
    answers: Object.fromEntries(Object.entries(work.answers || {}).map(([key, value]) => [key, cleanText(value)])),
    statements: Array.isArray(work.statements) ? work.statements.map(item => ({ style: cleanText(item.style), text: cleanText(item.text) })) : [],
  };
}

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
    if (!apiKey) throw new Error('Missing OPENAI_API_KEY.');

    const { answers = {}, purpose = {}, visionMission = {} } = JSON.parse(event.body || '{}');
    const compactAnswers = Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, cleanText(value)]));
    const requiredAnswerCount = Object.values(compactAnswers).filter(Boolean).length;
    if (requiredAnswerCount < 10) {
      return json(400, { error: 'Please answer all Target Audience questions before generating the profile.' });
    }

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        input: [
          {
            role: 'system',
            content: [
              {
                type: 'input_text',
                text: [
                  'You are Ana Rusu, founder of Souline, helping a woman founder clarify her target audience.',
                  'Write in a warm, strategic, emotionally intelligent voice.',
                  'Use Brand Purpose and Vision & Mission as context when provided, but do not copy them word for word.',
                  'Generate exactly three polished outputs: Primary Audience, Emotional Profile, and Audience Relationship.',
                  'Be specific and useful. Avoid generic personas, fake demographics, and invented details.',
                  'Reflect practical problems, emotional needs, trust signals, and who the brand is not for.',
                  'Each output should be 1-2 concise paragraphs, practical enough to guide messaging and design decisions.',
                ].join(' '),
              },
            ],
          },
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: `Target Audience exercise answers:\n${JSON.stringify(compactAnswers, null, 2)}\n\nBrand Purpose context, if available:\n${JSON.stringify(compactWork(purpose), null, 2)}\n\nVision & Mission context, if available:\n${JSON.stringify(compactWork(visionMission), null, 2)}`,
              },
            ],
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'target_audience_profile',
            strict: true,
            schema: {
              type: 'object',
              additionalProperties: false,
              properties: {
                statements: {
                  type: 'array',
                  minItems: 3,
                  maxItems: 3,
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    properties: {
                      style: {
                        type: 'string',
                        enum: ['Primary Audience', 'Emotional Profile', 'Audience Relationship'],
                      },
                      text: {
                        type: 'string',
                        minLength: 80,
                        maxLength: 1000,
                      },
                    },
                    required: ['style', 'text'],
                  },
                },
              },
              required: ['statements'],
            },
          },
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'OpenAI Target Audience generation failed.');
    }

    const textOutput = data.output_text || data.output?.flatMap(item => item.content || []).find(item => item.type === 'output_text')?.text;
    if (!textOutput) throw new Error('OpenAI did not return audience profile text.');
    return json(200, JSON.parse(textOutput));
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not generate your Target Audience profile.' });
  }
};
