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

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
    if (!apiKey) throw new Error('Missing OPENAI_API_KEY.');

    const { answers = {}, purpose = {} } = JSON.parse(event.body || '{}');
    const compactAnswers = Object.fromEntries(
      Object.entries(answers).map(([key, value]) => [key, cleanText(value)]),
    );
    const compactPurpose = {
      chosenText: cleanText(purpose.chosenText),
      chosenStatement: cleanText(purpose.chosenStatement),
      answers: Object.fromEntries(Object.entries(purpose.answers || {}).map(([key, value]) => [key, cleanText(value)])),
      statements: Array.isArray(purpose.statements) ? purpose.statements.map(item => ({ style: cleanText(item.style), text: cleanText(item.text) })) : [],
    };

    const requiredAnswerCount = Object.values(compactAnswers).filter(Boolean).length;
    if (requiredAnswerCount < 4) {
      return json(400, { error: 'Please answer more of the Vision & Mission questions before generating statements.' });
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
                  'You are Ana Rusu, founder of Souline, helping a woman founder clarify her brand Vision and Mission.',
                  'Write in a warm, strategic, emotionally intelligent voice.',
                  'Use the existing Brand Purpose as context when it is provided, but do not copy it word for word.',
                  'Generate exactly three polished outputs: one Vision statement, one Mission statement, and one Combined Direction statement.',
                  'The vision should describe the future the brand wants to help create.',
                  'The mission should describe what the brand does, for whom, and how.',
                  'Do not invent specific facts, industries, audiences, or offers that are not supported by the answers.',
                  'Each statement should be specific, usable, elegant, and 1-2 sentences.',
                ].join(' '),
              },
            ],
          },
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: `Vision & Mission exercise answers:\n${JSON.stringify(compactAnswers, null, 2)}\n\nExisting Brand Purpose context, if available:\n${JSON.stringify(compactPurpose, null, 2)}`,
              },
            ],
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'vision_mission_statements',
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
                        enum: ['Vision', 'Mission', 'Combined Direction'],
                      },
                      text: {
                        type: 'string',
                        minLength: 40,
                        maxLength: 700,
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
      throw new Error(data.error?.message || 'OpenAI Vision & Mission generation failed.');
    }

    const textOutput = data.output_text || data.output?.flatMap(item => item.content || []).find(item => item.type === 'output_text')?.text;
    if (!textOutput) throw new Error('OpenAI did not return statement text.');

    const parsed = JSON.parse(textOutput);
    return json(200, { statements: parsed.statements });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not generate Vision & Mission statements.' });
  }
};
