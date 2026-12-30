export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: "Voice is not configured." }, { status: 503 });
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const meeting = form?.get("purpose") === "meeting";
  if (!(audio instanceof File) || audio.size === 0 || audio.size > 12_000_000) {
    return Response.json({ error: "Invalid or oversized recording." }, { status: 400 });
  }
  const payload = new FormData();
  payload.append("file", audio, audio.name || "speech.webm");
  payload.append("model", "whisper-1");
  // Detect the spoken language, including bilingual Dutch/English meetings.
  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: payload,
    signal: AbortSignal.timeout(25000),
  }).catch(() => null);
  if (!response?.ok) {
    // Invalid media is different from a temporary provider/network failure.
    // Never log uploaded audio or return a raw provider response.
    const rejected = meeting && response && [400, 413, 415, 422].includes(response.status);
    return Response.json({ error: rejected ? "Recording format rejected." : "Transcription service unavailable." }, { status: rejected ? 415 : 502 });
  }
  const result = await response.json().catch(() => null);
  if (typeof result?.text !== "string") return Response.json({ error: "Invalid transcription response." }, { status: 502 });
  const text = result.text.trim();
  // Silence is a successful receipt in meeting mode, not a blocked queue.
  if (!text && !meeting) return Response.json({ error: "I didn't catch that. Try again." }, { status: 422 });
  return Response.json({ text }, { headers: { "Cache-Control": "no-store" } });
}
