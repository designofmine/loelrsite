// netlify/functions/loelr-openai.js
// Netlify (Node 18+) function to call OpenAI Chat Completions
// Expects POST JSON: { prompt, style?, length? }

const OPENAI_BASE = "https://api.openai.com/v1";

exports.handler = async function (event, context) {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Method not allowed. Use POST." })
      };
    }

    let payload;
    try {
      payload = JSON.parse(event.body || "{}");
    } catch (err) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Invalid JSON body" })
      };
    }

    const { prompt, style, length } = payload;
    if (!prompt || typeof prompt !== "string") {
      return {
        statusCode: 422,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Missing or invalid 'prompt' field" })
      };
    }

    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      console.error("Missing OPENAI_API_KEY");
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Server misconfigured: missing OPENAI_API_KEY" })
      };
    }

    // Allow configurable model via env; fallback safe default
    const model = process.env.MODEL_NAME || "gpt-3.5-turbo";

    const systemPrompt = process.env.SYSTEM_PROMPT ||
      `You are Loelr, a concise poetic lineage generator. Keep outputs evocative, concrete, and suited to the requested voice.`;

    const userPrompt = `${prompt}${style ? `\nStyle: ${style}` : ""}${length ? `\nLength: ${length}` : ""}`;

    const body = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      max_tokens: Number(process.env.MAX_TOKENS || 400),
      temperature: Number(process.env.TEMPERATURE || 0.8)
    };

    const res = await fetch(`${OPENAI_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`
      },
      body: JSON.stringify(body)
    });

    const rawText = await res.text();
    if (!res.ok) {
      console.error("OpenAI error:", res.status, rawText);
      let details = rawText;
      try { details = JSON.parse(rawText); } catch (_) {}
      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "OpenAI API error", status: res.status, details })
      };
    }

    const json = JSON.parse(rawText);
    // Defensive extraction for Chat Completions
    const assistant = Array.isArray(json.choices) && json.choices[0]?.message?.content
      ? json.choices[0].message.content
      : (json.choices?.[0]?.text ?? null);

    const payloadOut = {
      ok: true,
      model: json.model || model,
      assistant,
      raw: json
    };

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify(payloadOut)
    };

  } catch (err) {
    console.error("Function fatal error:", err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Internal server error" })
    };
  }
};
