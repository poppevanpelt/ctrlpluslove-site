import type { AudioSegment } from "./audio-vault";

const RATE = 16000;
const MAX_WAV_BYTES = 192 * 1024 * 1024;

export function audioExtension(type: string): string {
  if (type.includes("wav")) return "wav";
  if (type.includes("webm")) return "webm";
  if (type.includes("ogg")) return "ogg";
  if (type.includes("mp4") || type.includes("m4a")) return "m4a";
  return "bin";
}

export function pcm16(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  if (!channels.length || !sampleRate || !channels[0].length) throw new Error("Empty decoded audio");
  const count = Math.max(1, Math.round(channels[0].length * RATE / sampleRate));
  const result = new ArrayBuffer(count * 2);
  const view = new DataView(result);
  for (let i = 0; i < count; i++) {
    const position = i * sampleRate / RATE;
    const left = Math.min(channels[0].length - 1, Math.floor(position));
    const right = Math.min(channels[0].length - 1, left + 1);
    const fraction = position - Math.floor(position);
    let sample = 0;
    for (const channel of channels) sample += channel[left] * (1-fraction) + channel[right] * fraction;
    sample = Math.max(-1, Math.min(1, sample / channels.length));
    view.setInt16(i*2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return result;
}

export function waveFile(parts: ArrayBuffer[]): Blob {
  const size = parts.reduce((sum, part) => sum + part.byteLength, 0);
  if (!size || size % 2 || size > MAX_WAV_BYTES) throw new Error("WAV exceeds local reconstruction limit or is empty");
  const header = new DataView(new ArrayBuffer(44));
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) header.setUint8(offset+i, text.charCodeAt(i));
  };
  write(0,"RIFF"); header.setUint32(4,size+36,true); write(8,"WAVE");
  write(12,"fmt "); header.setUint32(16,16,true); header.setUint16(20,1,true);
  header.setUint16(22,1,true); header.setUint32(24,RATE,true); header.setUint32(28,RATE*2,true);
  header.setUint16(32,2,true); header.setUint16(34,16,true);
  write(36,"data"); header.setUint32(40,size,true);
  return new Blob([header.buffer,...parts], {type:"audio/wav"});
}

async function decode(blob: Blob): Promise<ArrayBuffer> {
  const context = new OfflineAudioContext(1,1,RATE);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  return pcm16(Array.from({length:audio.numberOfChannels}, (_,i) => audio.getChannelData(i)), audio.sampleRate);
}

// Never concatenate MP4/WebM containers; decode each standalone recording.
// A failed segment prevents an apparently complete WAV; retain the originals.
export async function reconstructAudio(rows: AudioSegment[], progress?: (done: number,total: number) => void, signal?: AbortSignal): Promise<{blob:Blob; seconds:number}> {
  const ordered = [...new Map(rows.map(row => [row.id,row])).values()].sort((a,b) => a.sequence !== undefined && b.sequence !== undefined ? a.sequence-b.sequence || a.id.localeCompare(b.id) : a.at-b.at || a.id.localeCompare(b.id));
  const parts: ArrayBuffer[] = [];
  let size = 0;
  for (const [i,row] of ordered.entries()) {
    if (signal?.aborted) throw signal.reason;
    let part: ArrayBuffer;
    try { part = await decode(row.audio); }
    catch { throw new Error(`Segment ${i+1} could not be decoded. Keep the original ZIP.`); }
    if (signal?.aborted) throw signal.reason;
    size += part.byteLength;
    if (size > MAX_WAV_BYTES) throw new Error("Meeting is too long to reconstruct in this browser. Download the original ZIP.");
    parts.push(part); progress?.(i+1,ordered.length);
  }
  return {blob:waveFile(parts), seconds:size/(RATE*2)};
}

export class SegmentTranscriptionError extends Error {
  readonly status: number;
  constructor(status: number) { super(`Transcription request failed (HTTP ${status})`); this.status = status; }
  get permanent() { return [400,413,415,422].includes(this.status); }
}

export async function transcribeSegment(row: AudioSegment, signal: AbortSignal): Promise<string> {
  if (signal.aborted) throw signal.reason;
  let audio = row.audio;
  // Safari can produce Opus inside MP4. Decode locally and send standard PCM
  // WAV, not an extension change. Preserve original bytes in the vault.
  try { audio = waveFile([await decode(row.audio)]); }
  catch { /* Browser codec support varies; use the original container as fallback. */ }
  if (signal.aborted) throw signal.reason;
  const form = new FormData();
  form.append("audio",audio,"meeting."+audioExtension(audio.type));
  form.append("purpose","meeting");
  const response = await fetch("/api/savannah-transcribe", {
    method:"POST",body:form,signal:AbortSignal.any([signal,AbortSignal.timeout(45000)])
  });
  if (!response.ok) throw new SegmentTranscriptionError(response.status);
  const result = await response.json();
  if (typeof result.text !== "string") throw new Error("Invalid transcript response");
  return result.text.trim();
}

// A permanent failure is a durable receipt too, but never a successful text
// receipt. Retain the original blob and let the next segment proceed.
export async function settleSegment(
  row: AudioSegment, signal: AbortSignal,
  transcribe: (row: AudioSegment, signal: AbortSignal) => Promise<string> = transcribeSegment,
): Promise<AudioSegment> {
  try {
    const text = await transcribe(row, signal);
    if (signal.aborted) throw signal.reason;
    return {...row, text, transcriptionError:undefined};
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    if (error instanceof SegmentTranscriptionError && error.permanent) {
      return {...row, text:undefined, transcriptionError:error.message};
    }
    throw error; // transient: leave the durable audio pending
  }
}

export async function recoverSegments(
  rows: AudioSegment[], signal: AbortSignal,
  save: (row: AudioSegment) => Promise<void>,
  onReceipt: (row: AudioSegment) => void,
  retryRejected = false,
  transcribe: (row: AudioSegment, signal: AbortSignal) => Promise<string> = transcribeSegment,
) {
  for (const row of rows) {
    if (signal.aborted) throw signal.reason;
    if (row.text !== undefined || (row.transcriptionError && !retryRejected)) continue;
    const receipt = await settleSegment(row, signal, transcribe);
    if (signal.aborted) throw signal.reason;
    await save(receipt);
    onReceipt(receipt);
  }
}
