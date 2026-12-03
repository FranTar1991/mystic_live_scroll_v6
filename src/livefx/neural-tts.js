/**
 * Infrastructure adapter for Microsoft Edge Neural TTS synthesis.
 */

const { NEURAL_VOICES } = require("./catalog");

async function synthesizeNeuralSpeech(rawText, voiceURI, rate) {
  const text = typeof rawText === "string" ? rawText.trim().slice(0, 300) : "";
  if (!text) return { ok: false, error: "Empty speech text." };
  const requested =
    typeof voiceURI === "string" && voiceURI.startsWith("neural:")
      ? voiceURI.slice("neural:".length)
      : "es-MX-DaliaNeural";
  const voice = NEURAL_VOICES.has(requested) ? requested : "es-MX-DaliaNeural";
  const clamped = Number.isFinite(Number(rate))
    ? Math.max(0.75, Math.min(1.35, Number(rate)))
    : 1;
  const pct = Math.round((clamped - 1) * 100);
  const rateString = `${pct >= 0 ? "+" : ""}${pct}%`;

  try {
    const mod = await import("msedge-tts");
    const { MsEdgeTTS, OUTPUT_FORMAT } = mod;
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: rateString });
    const buffer = await new Promise((resolve, reject) => {
      const chunks = [];
      const timer = setTimeout(() => reject(new Error("Neural TTS timed out.")), 6500);
      audioStream.on("data", (chunk) =>
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
      );
      audioStream.on("end", () => {
        clearTimeout(timer);
        resolve(Buffer.concat(chunks));
      });
      audioStream.on("error", (err) => {
        clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      });
    });
    if (!buffer.length) return { ok: false, error: "Neural TTS returned empty audio." };
    return { ok: true, audioBase64: buffer.toString("base64"), mimeType: "audio/mpeg" };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

module.exports = { synthesizeNeuralSpeech };
