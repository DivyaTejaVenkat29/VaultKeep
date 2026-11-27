import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { extract, fallbackExtract } from "../src/lib/extraction";
const valid = {
  ...fallbackExtract(),
  brand: "LG",
  serialNumber: "A01O0I",
  purchaseDate: "2024-11-04",
  purchasePrice: 26000,
  confidence: 0.8,
  warnings: [],
};
const reply = (value: unknown, finishReason = "STOP") =>
  Response.json({
    candidates: [
      { finishReason, content: { parts: [{ text: JSON.stringify(value) }] } },
    ],
  });
beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key-not-a-real-secret");
  vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
  vi.stubEnv("OPENAI_API_KEY", "unused-openai-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Gemini extraction", () => {
  it("prefers Gemini, sends image/PDF bytes with a private header, and validates fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(valid));
    vi.stubGlobal("fetch", fetchMock);
    const result = await extract([
      { data: Buffer.from("image"), mime: "image/jpeg" },
      { data: Buffer.from("pdf"), mime: "application/pdf" },
    ]);
    expect(result).toMatchObject({
      mode: "gemini",
      serialNumber: "A01O0I",
      purchasePrice: 26000,
    });
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(url).not.toContain("test-key");
    expect(request.headers["x-goog-api-key"]).toBe(
      "test-key-not-a-real-secret",
    );
    const body = JSON.parse(request.body);
    expect(body.contents[0].parts[0].text).toContain(
      "Only populate serialNumber when explicitly labeled",
    );
    expect(body.contents[0].parts[1].inlineData).toEqual({
      mimeType: "image/jpeg",
      data: Buffer.from("image").toString("base64"),
    });
    expect(body.contents[0].parts[2].inlineData.mimeType).toBe(
      "application/pdf",
    );
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.responseJsonSchema.required).toContain(
      "serialNumber",
    );
  });
  it.each([
    [429, "quota"],
    [403, "permissions"],
    [404, "model"],
    [400, "request"],
  ])(
    "handles HTTP %s without exposing upstream details",
    async (status, message) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValue(
            new Response("private upstream content", { status }),
          ),
      );
      await expect(extract([])).rejects.toThrow(new RegExp(message, "i"));
    },
  );
  it("rejects invalid fields instead of returning them to the form", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(reply({ ...valid, purchaseDate: "2024-02-31" })),
    );
    await expect(extract([])).rejects.toThrow("invalid purchase details");
  });
  it.each(["MAX_TOKENS", "SAFETY"])(
    "rejects incomplete or blocked output: %s",
    async (reason) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(valid, reason)));
      await expect(extract([])).rejects.toThrow("complete readable details");
    },
  );
  it("reports network failures without leaking the underlying error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("private debug data")),
    );
    await expect(extract([])).rejects.toThrow("could not be reached");
  });
  it("rejects oversized inline payloads before making a request", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    await expect(
      extract([
        { data: Buffer.alloc(15 * 1024 * 1024), mime: "application/pdf" },
      ]),
    ).rejects.toThrow("too large");
    expect(mock).not.toHaveBeenCalled();
  });
});
