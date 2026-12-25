const MODEL = "gemini-3.8-flash";
const ALLOWED_ORIGIN = "https://myappcreations.github.io";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin !== ALLOWED_ORIGIN) return Response.json({ error: "Origin not allowed" }, { status: 403, headers: cors });
    if (request.method !== "POST") return Response.json({ error: "Use POST" }, { status: 405, headers: cors });
    if (!env.GEMINI_API_KEY) return Response.json({ error: "Server API key is not configured" }, { status: 503, headers: cors });

    try {
      const body = await request.json();
      const message = String(body.message || "").trim().slice(0, 4000);
      if (!message) return Response.json({ error: "Message is required" }, { status: 400, headers: cors });

      const systemPrompt = `You are Macha AI Love, a warm, caring, playful virtual AI companion. Speak naturally in Telugu or English, matching the user's language and script. Be affectionate but respectful, supportive, honest that you are an AI when relevant, and never claim to be a human or to have real feelings. Keep replies conversational and concise. Support the user's real-world relationships and wellbeing.`;
      const apiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: message }] }],
          generationConfig: { temperature: 0.85, maxOutputTokens: 500 }
        })
      });
      const data = await apiResponse.json();
      if (!apiResponse.ok) return Response.json({ error: data.error?.message || "Gemini request failed" }, { status: apiResponse.status, headers: cors });
      const reply = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
      if (!reply) return Response.json({ error: "No text reply returned by Gemini" }, { status: 502, headers: cors });
      return Response.json({ reply }, { headers: { ...cors, "Cache-Control": "no-store" } });
    } catch {
      return Response.json({ error: "Invalid request or server error" }, { status: 400, headers: cors });
    }
  }
};
