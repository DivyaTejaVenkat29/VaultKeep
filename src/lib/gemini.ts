import { HttpError } from "./security";

export async function extractWithGemini(
  files: { data: Buffer; mime: string }[],
  prompt: string,
  schema: Record<string, unknown>,
) {
  const key = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  if (!key)
    throw new HttpError(503, "Set GEMINI_API_KEY in the server environment.");
  if (!/^gemini-[a-zA-Z0-9.-]+$/.test(model))
    throw new HttpError(503, "GEMINI_MODEL must be a Gemini model ID.");
  const body = JSON.stringify({
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          ...files.map((file) => ({
            inlineData: {
              mimeType: file.mime,
              data: file.data.toString("base64"),
            },
          })),
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: schema,
      maxOutputTokens: 8192,
    },
  });
  // Inline requests include base64 overhead. Keep below Google's 20 MB request limit.
  if (Buffer.byteLength(body) > 19 * 1024 * 1024)
    throw new HttpError(
      413,
      "These documents are too large for Gemini together. Extract one document at a time or upload smaller files.",
    );
  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(60000),
        cache: "no-store",
      },
    );
  } catch {
    throw new HttpError(
      502,
      "Gemini could not be reached or timed out. Please try again.",
    );
  }
  if (!response.ok) {
    const message =
      response.status === 429
        ? "Gemini quota or rate limit reached. Check your Google AI Studio quota and billing, then retry."
        : response.status === 401 || response.status === 403
          ? "Gemini rejected access. Check GEMINI_API_KEY and its API permissions."
          : response.status === 400
            ? "Gemini rejected the request. Check your API key, model and document format."
            : response.status === 404
              ? "Gemini model is unavailable. Set GEMINI_MODEL to a model enabled for your key."
              : "Gemini is temporarily unavailable. Please try again.";
    // Never expose upstream response bodies, which may echo sensitive request data.
    throw new HttpError(response.status === 429 ? 429 : 502, message);
  }
  try {
    const result = (await response.json()) as {
      promptFeedback?: { blockReason?: string };
      candidates?: {
        finishReason?: string;
        content?: { parts?: { text?: string; thought?: boolean }[] };
      }[];
    };
    const candidate = result.candidates?.[0];
    if (
      result.promptFeedback?.blockReason ||
      candidate?.finishReason !== "STOP"
    )
      throw new Error("Incomplete response");
    const text = candidate.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text || "")
      .join("");
    if (!text) throw new Error("Empty response");
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(
      502,
      "Gemini did not return complete readable details. Try a clearer document or enter the details manually.",
    );
  }
}
