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

    const { answers = {} } = JSON.parse(event.body || '{}');
    const compactAnswers = Object.fromEntries(
      Object.entries(answers).map(([key, value]) => [key, cleanText(value)]),
    );

    const requiredAnswerCount = Object.values(compactAnswers).filter(Boolean).length;
    if (requiredAnswerCount < 4) {
      return json(400, { error: 'Please answer more of the Brand Purpose questions before generating statements.' });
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
                  'You are Ana Rusu, founder of Souline, helping a woman founder clarify her brand purpose.',
                  'Write in a warm, strategic, emotionally intelligent voice.',
                  'The founder answered a guided exercise in three parts: The Problem (q1, q2), The Why (q3, q4), and The Impact (q5, q6).',
                  'Produce three things, grounded only in her answers:',
                  '1) Exactly three polished brand purpose statement options, each 1-2 sentences, specific, usable, and elegant. A purpose is the change she wants to create, not a description of her product.',
                  '2) "Why It Matters": one short paragraph (2-4 sentences) explaining the deeper reason behind the business, drawing on the problem and her personal motivation.',
                  '3) "Impact Statement": one future-oriented sentence describing the change the brand wants to create in the world.',
                  'Do not invent specific facts, industries, or audiences that are not supported by the answers. Never mention logos, colours, or visuals.',
                ].join(' '),
              },
            ],
          },
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: `Brand Purpose exercise answers:\n${JSON.stringify(compactAnswers, null, 2)}`,
              },
            ],
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'brand_purpose_statements',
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
                        enum: ['Clear Strategic', 'Emotional', 'Visionary'],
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
                whyItMatters: {
                  type: 'string',
                  minLength: 40,
                  maxLength: 700,
                },
                impact: {
                  type: 'string',
                  minLength: 30,
                  maxLength: 500,
                },
              },
              required: ['statements', 'whyItMatters', 'impact'],
            },
          },
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'OpenAI statement generation failed.');
    }

    const textOutput = data.output_text || data.output?.flatMap(item => item.content || []).find(item => item.type === 'output_text')?.text;
    if (!textOutput) throw new Error('OpenAI did not return statement text.');

    const parsed = JSON.parse(textOutput);
    return json(200, {
      statements: parsed.statements,
      whyItMatters: parsed.whyItMatters,
      impact: parsed.impact,
    });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Could not generate brand purpose statements.' });
  }
};
