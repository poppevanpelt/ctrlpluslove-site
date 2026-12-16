"use client";

import { useEffect, useRef, useState } from "react";
import { MeetingQueue } from "./meeting-queue";
import { saveAudio, readAudio, checkAudioVault, type AudioSegment } from "./audio-vault";

// Each segment is a complete media file; arbitrary MediaRecorder timeslices
// cannot reliably be decoded on their own, particularly on Safari.
const SEGMENT_MS = 5000;

const MEETING_DRAFT_KEY = 'savannah-meeting-transcript-v1';
type Props = { unavailable: boolean; speaking: boolean; onTranscript: (text: string) => void; onRecall: (text: string) => void; onFlag: (text: string) => void; onActive: (active: boolean) => void };

// ZIP32, stored entries. Keep the original standalone Safari containers intact.
async function audioArchive(rows: AudioSegment[]) {
  const segments = [...new Map(rows.map(row => [row.id, row])).values()]
    .sort((a,b) => a.at - b.at || a.id.localeCompare(b.id));
  if (!segments.length || segments.length >= 65535) throw new Error("Invalid segment count");
  const table = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let i=0; i<8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    return value;
  });
  const files: BlobPart[] = [], directory: BlobPart[] = [];
  let offset = 0, size = 0;
  for (const [index, row] of segments.entries()) {
    const ext = row.audio.type.includes("webm") ? "webm" : "m4a";
    const name = new TextEncoder().encode(String(index+1).padStart(5,"0") + "." + ext);
    let crc = -1;
    for (const byte of new Uint8Array(await row.audio.arrayBuffer())) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(12, 33, true);
    local.setUint32(14, ~crc, true);
    local.setUint32(18, row.audio.size, true);
    local.setUint32(22, row.audio.size, true);
    local.setUint16(26, name.length, true);
    files.push(local.buffer, name, row.audio);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer,6,26).set(new Uint8Array(local.buffer,4));
    entry.setUint32(42, offset, true);
    directory.push(entry.buffer, name);
    offset += 30 + name.length + row.audio.size;
    size += 46 + name.length;
    if (offset + size >= 0xffffffff) throw new Error("Archive too large");
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, segments.length, true);
  end.setUint16(10, segments.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return { count: segments.length, blob: new Blob([...files,...directory,end.buffer], { type: "application/zip" }) };
}

export default function MeetingListener(props: Props) {
  const callbacks = useRef(props);
  useEffect(() => { callbacks.current = props; });
  const sidecar = useRef<Window | null>(null);
  const [sidecarStatus, setSidecarStatus] = useState("");
  const [review, setReview] = useState(false);
  const [mobileCues, setMobileCues] = useState(false);
  const [cueText, setCueText] = useState("");
  const latestCue = useRef("");
  function renderSidecar() {
    const w = sidecar.current;
    if (!w || w.closed) return;
    try {
      w.postMessage({type:"SAVANNAH_CUE",text:latestCue.current},window.location.origin);
    } catch { sidecar.current = null; }
  }
  function openSidecar() {
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches)) { setMobileCues(true); return; }
    if (sidecar.current && !sidecar.current.closed) { sidecar.current.focus(); return; }
    const w = window.open("/savannah-sidecar.html", "_blank", "popup,width=390,height=490");
    if (!w) { setSidecarStatus("Allow pop-ups to open Sidecar."); return; }
    sidecar.current = w;
    w.addEventListener("load", renderSidecar);
    renderSidecar();
    setSidecarStatus("Sidecar opened. No additional microphone is used.");
  }
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if(e.origin===window.location.origin && e.source===sidecar.current && e.data?.type==="SAVANNAH_DISMISS"){latestCue.current="";setCueText("");}
    };
    window.addEventListener("message",receive);
    return () => {window.removeEventListener("message",receive);sidecar.current?.close();};
  }, []);
  const [active, setActive] = useState(false);
  const [opening, setOpening] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [status, setStatus] = useState("She listens until you end the meeting.");
  const [retry, setRetry] = useState(false);
  const meetingWords = useRef<string[]>([]);
  const meetingId = useRef<string>("");
  const startedAt = useRef<string>("");
  const [wordsReady, setWordsReady] = useState(false);
  const [preview, setPreview] = useState("");
  const [consent, setConsent] = useState(false);
  const [recallEnabled, setRecallEnabled] = useState(false);
  const [handoffStatus, setHandoffStatus] = useState("");
  const [recoverable, setRecoverable] = useState(false);
  const [vaultReady, setVaultReady] = useState(false);
  const [audioStatus, setAudioStatus] = useState("");
  const [captureStatus, setCaptureStatus] = useState("Microphone not started");
  const [storedMs, setStoredMs] = useState(0);
  const [storedCount, setStoredCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const emergencyAudio = useRef<AudioSegment[]>([]);
  const [backupAvailable, setBackupAvailable] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Transcript not yet saved.");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MEETING_DRAFT_KEY);
      if (!saved) { void checkAudioVault().then(() => setVaultReady(true)).catch(() => setAudioStatus("Audio storage unavailable.")); return; }
      const data = JSON.parse(saved) as { words?: unknown; id?: string; startedAt?: string };
      if (!Array.isArray(data.words)) return;
      const words = data.words.filter((word): word is string => typeof word === "string");
      meetingWords.current = words;
      meetingId.current = data.id || "legacy";
      startedAt.current = data.startedAt || "";
      setWordsReady(words.length > 0);
      setPreview(words.join("\n"));
      if (words.length) setSaveStatus("Recovered transcript from this device.");
      void readAudio(meetingId.current).then(rows => { setRecoverable(rows.some(row => row.text === undefined)); setBackupAvailable(rows.length > 0); setVaultReady(true); if (rows.length) setAudioStatus(`${rows.length} audio segments stored on this device. Recording gaps cannot be excluded.`); }).catch(() => setAudioStatus("Audio storage unavailable."));
    } catch { setSaveStatus("Saved transcript could not be read. Do not clear browser data."); }
  }, []);
  function saveTranscript(words: string[]): boolean {
    try {
      window.localStorage.setItem(MEETING_DRAFT_KEY, JSON.stringify({ id: meetingId.current, startedAt: startedAt.current, words, savedAt: new Date().toISOString() }));
      setSaveStatus("Transcript saved on this device.");
      setPreview(words.join("\n")); return true;
    } catch { setSaveStatus("SAVE FAILED. Download the transcript before leaving."); setPreview(words.join("\n")); return false; }
  }
  async function recoverAudio() {
    if (active || opening || finishing || !recoverable || !consent) return;
    setFinishing(true); setConsent(false);
    try {
      const rows = await readAudio(meetingId.current);
      for (const row of rows) {
        if (row.text !== undefined) continue;
        const form = new FormData();
        form.append("audio", row.audio, row.audio.type.includes("webm") ? "meeting.webm" : "meeting.m4a");
        const response = await fetch("/api/savannah-transcribe", { method:"POST", body:form, signal:AbortSignal.timeout(45000) });
        if (!response.ok) throw new Error("Recovery transcription unavailable");
        const result = await response.json();
        if (typeof result.text !== "string") throw new Error("Invalid transcript");
        await saveAudio({...row, text:result.text.trim()});
      }
      const verified = await readAudio(meetingId.current);
      meetingWords.current = verified.flatMap(row => row.text ? [row.text] : []);
      if (!saveTranscript(meetingWords.current)) throw new Error("Transcript storage failed");
      setWordsReady(meetingWords.current.length > 0);
      setRecoverable(false);
      setStatus("Stored segments recovered. Audio not captured during interruptions cannot be restored.");
      setAudioStatus("Recovery finished. Recording gaps cannot be excluded.");
    } catch { setAudioStatus("Recovery incomplete. Stored audio retained; retry recovery."); }
    finally { setFinishing(false); }
  }
  const [exporting, setExporting] = useState(false);
  async function downloadAudioBackup() {
    const id = meetingId.current;
    setExporting(true);
    setAudioStatus("Preparing saved audio…");
    try {
      let partial = false;
      const rows = await readAudio(id).catch(() => { partial = true; return []; });
      const {blob,count} = await audioArchive([...rows, ...emergencyAudio.current.filter(row => row.meetingId === id)]);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = `savannah-${id}-${count}-segments.zip`;
      document.body.appendChild(link);
      link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setAudioStatus(`ZIP prepared with ${count} segments. ${partial ? "Storage unavailable. Emergency audio only." : "Check the download. Recording gaps are possible."}`);
    } catch { setAudioStatus("Could not export audio. Keep this page open."); }
    finally { setExporting(false); }
  }
  function downloadTranscript(format = "txt") {
    const blob = new Blob([meetingWords.current.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `savannah-meeting-${meetingId.current || "legacy"}.${format}`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const control = useRef<{ stop: () => void; retry: () => void; dispose: () => void } | null>(null);
  const generation = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; control.current?.dispose(); }; }, []);

  function performAutopsy() {
    if (active || finishing || !wordsReady) return;
    const origin = "https://ctrl-love-meeting-autopsy.lovable.app";
    const tab = window.open(origin + "/", "_blank");
    if (!tab) { setHandoffStatus("Allow pop-ups and try again. Nothing sent."); return; }
    const transcript = meetingWords.current.join("\n").slice(-90000);
    let sent = false;
    const receive = (event: MessageEvent) => {
      if (sent || event.origin !== origin || event.source !== tab || event.data?.type !== "CTRL_LOVE_AUTOPSY_READY" || event.data?.version !== 1) return;
      sent = true;
      window.removeEventListener("message", receive);
      window.clearTimeout(timeout);
      tab.postMessage({ type: "CTRL_LOVE_AUTOPSY_TRANSCRIPT", version: 1, transcript, source: "Savannah meeting" }, origin);
      setHandoffStatus("Transcript handed to Autopsy. Review it in the new tab.");
    };
    window.addEventListener("message", receive);
    const timeout = window.setTimeout(() => { window.removeEventListener("message", receive); if (!sent) setHandoffStatus("No connection confirmation. Try again."); }, 60000);
    setHandoffStatus("Waiting for the Autopsy to receive your transcript…");
  }

  async function start() {
    if (opening || active || finishing || control.current || props.unavailable || !consent || recoverable || !vaultReady || emergencyAudio.current.length > 0) return;
    latestCue.current = ""; setCueText(""); setReview(false); renderSidecar();
    callbacks.current.onRecall(""); setRecallEnabled(false); setConsent(false);
    setOpening(true);
    callbacks.current.onActive(true);
    setRetry(false);
    setStoredMs(0); setStoredCount(0); setPendingCount(0); setDiagnostics([]); setCaptureStatus("Opening microphone"); setAudioStatus(""); setBackupAvailable(false);
    // Preserve the previous session before starting a separate recording.
    setHandoffStatus("");
    setStatus("Opening meeting microphone…");
    const token = ++generation.current;
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Meeting microphone is unavailable in this browser.");
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!mounted.current || token !== generation.current) { stream.getTracks().forEach(t => t.stop()); return; }
      context = new AudioContext();
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(type => MediaRecorder.isTypeSupported(type));
      const tracks = stream.getAudioTracks();
      const recordingStream = stream;
      const audioContext = context;
      let ended = false;
      let retryTimer = 0;
      let retryDelay = 2000;
      let finalSegmentPending = false;
      let disposed = false;
      let capture: MediaRecorder | null = null;
      let interval = 0;
      let boundaryTimer = 0;
      let speechFrames = 0;
      let silenceAt = 0;
      let segmentStarted = 0;
      let pendingWrites = 0;
      let storageFailed = false;
      let closed = false;
      let finishTimer = 0;
      let inFlightReceipt = false;
      let judgmentRunning = false;
      let accumulated = "";
      let analyzedLength = 0;
      let lastAnalysis = 0;
      let lastFlag = 0;
      const flags: string[] = [];
      const requests = new AbortController();
      const valid = () => !disposed && mounted.current && generation.current === token;
      const sayStatus = (text: string) => { if (valid()) setStatus(text); };
      const sessionId = crypto.randomUUID();
      let lastBlocked = false;
      function diagnostic(event: string) {
        const line = new Date().toISOString() + " " + event;
        if (valid()) setDiagnostics(old => [...old.slice(-199), line]);
        try {
          const key = "savannah-diagnostics-" + sessionId;
          const old = JSON.parse(localStorage.getItem(key) || "[]") as string[];
          localStorage.setItem(key, JSON.stringify([...old.slice(-199), line]));
        } catch { /* diagnostic storage is best effort */ }
      }
      const onOnline = () => { if (!ended && valid()) { diagnostic("Network online"); queue.retry(); } };
      const onOffline = () => { if (!ended && valid()) diagnostic("Network offline"); };
      function captureHealth() {
        if (!valid() || ended) return;
        setCaptureStatus(document.hidden ? "Capture unverified while page is hidden" : tracks.some(t => t.readyState !== "live" || t.muted) ? "Microphone interrupted" : capture?.state === "recording" ? "Microphone recording" : "Between audio segments");
      }
      let wake: WakeLockSentinel | null = null;
      async function keepAwake() {
        if (!ended && document.visibilityState === "visible" && navigator.wakeLock) {
          try { wake = await navigator.wakeLock.request("screen"); if (ended) void wake.release(); } catch { /* Screen-awake hint remains visible. */ }
        }
      }
      void keepAwake();
      const onVisibility = () => {
        diagnostic(document.hidden ? "Page hidden; capture may pause" : "Page visible"); captureHealth();
        if (document.hidden) sayStatus("Recording cannot be verified while the page is hidden.");
        else { if (queue.paused) queue.retry(); else if (!ended) sayStatus(capture?.state === "recording" ? "Meeting listening is active." : "Microphone paused."); void keepAwake(); }
      };
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
      async function judge() {
        if (judgmentRunning || ended || accumulated.length - analyzedLength < 150 || Date.now() - lastAnalysis < 30000 || Date.now() - lastFlag < 90000) return;
        const snapshot = accumulated;
        lastAnalysis = Date.now(); judgmentRunning = true;
        try {
          const response = await fetch("/api/savannah-meeting", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ transcript: snapshot.slice(-18000), previousFlags: flags.slice(-6) }),
            signal: AbortSignal.any([requests.signal, AbortSignal.timeout(40000)]),
          });
          if (!response.ok) throw new Error("Judgment unavailable");
          const result = await response.json();
          if (!valid() || ended) return;
          analyzedLength = snapshot.length;
          if (typeof result.flag === "string" && result.flag.trim() && !flags.includes(result.flag)) {
            flags.push(result.flag); lastFlag = Date.now();
            latestCue.current = result.flag; setCueText(result.flag); renderSidecar();
          }
        } catch { if (valid() && !ended) sayStatus("Judgment connection interrupted."); } finally { judgmentRunning = false; }
      }
      const queue = new MeetingQueue<AudioSegment>(async row => {
        const blob = row.audio;
        if (!valid()) return;
        const form = new FormData();
        form.append("audio", blob, blob.type.includes("webm") ? "meeting.webm" : "meeting.m4a");
        let response: Response | undefined;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            response = await fetch("/api/savannah-transcribe", { method: "POST", body: form, signal: AbortSignal.any([requests.signal, AbortSignal.timeout(45000)]) });
            if (response.status < 500) break;
          } catch (error) { if (requests.signal.aborted || attempt === 1) throw error; }
        }
        if (!response) throw new Error("Recording upload failed");
        // Empty/silent recordings are expected during listening, not failures.
        // Non-success responses retain the recording for recovery.
        const result = await response.json();
        if (!response.ok || typeof result.text !== "string") throw new Error(result.error || "Recording upload failed");
        if (!valid() || closed) return;
        const text = result.text.trim();
        inFlightReceipt = true;
        try { await saveAudio({...row, text}); } finally { inFlightReceipt = false; }
        if (!valid() || closed) return;
        if (!text) return;
        meetingWords.current.push(text);
        if (!saveTranscript(meetingWords.current)) { storageFailed = true; setRecoverable(true); }
        setWordsReady(true);
        callbacks.current.onTranscript(text);
        accumulated += "\n" + text;
        // Keep a bounded working window; the visible transcript keeps all turns.
        if (accumulated.length > 24000) { accumulated = accumulated.slice(-18000); analyzedLength = 0; }
        void judge();
      }, (pending, blocked) => {
        if (!valid() || closed) return;
        if (ended) { void finishLocally(); return; }
        setRetry(blocked); setPendingCount(pending);
        if (blocked !== lastBlocked) { diagnostic(blocked ? "Transcription queue blocked" : "Transcription queue resumed"); lastBlocked = blocked; }
        if (blocked) {
          sayStatus("Connection interrupted. Saved audio retained locally. Reconnecting automatically…");
          if (!retryTimer) { retryTimer = window.setTimeout(() => { retryTimer = 0; queue.retry(); }, retryDelay); retryDelay = Math.min(retryDelay * 2, 30000); }
        } else { window.clearTimeout(retryTimer); retryTimer = 0; retryDelay = 2000; }
        if (blocked) return;
        else if (!ended) sayStatus(pending > 1 ? "Listening · catching up on the transcript…" : "Meeting listening is active.");

      });
      async function finishLocally() {
        if (!ended || closed || finalSegmentPending || pendingWrites || inFlightReceipt || !valid()) return;
        closed = true;
        window.clearTimeout(retryTimer); retryTimer = 0;
        queue.cancel(); requests.abort();
        setRetry(false);
        try {
          const rows = await readAudio(sessionId);
          if (!valid()) return;
          const pending = rows.some(row => row.text === undefined);
          meetingWords.current = rows.flatMap(row => row.text ? [row.text] : []);
          const saved = saveTranscript(meetingWords.current);
          setWordsReady(meetingWords.current.length > 0);
          setPendingCount(rows.filter(row => row.text === undefined).length);
          setRecoverable(pending || !saved);
          setAudioStatus(storageFailed ? "Some audio could not be stored. Keep this page open and download the audio ZIP." : pending ? "Meeting ended. Audio saved on this device; transcription can resume later." : "Meeting ended. Stored segments processed; recording gaps cannot be excluded.");
          setBackupAvailable(rows.length > 0 || emergencyAudio.current.length > 0);
        } catch {
          if (valid()) { setRecoverable(true); setAudioStatus("Could not verify local storage. Keep this page open."); }
        } finally {
          window.clearTimeout(finishTimer);
          if (valid()) { control.current = null; setFinishing(false); callbacks.current.onActive(false); sayStatus("Meeting ended. Review local audio status."); }
        }
      }
      function beginSegment() {
        if (ended || !valid()) return;

        const chunks: Blob[] = [];
        speechFrames = 0; silenceAt = 0; segmentStarted = performance.now();
        const thisSegmentStarted = segmentStarted;
        const segment = new MediaRecorder(recordingStream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 });
        capture = segment;
        segment.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        segment.onerror = () => { diagnostic("MediaRecorder error"); sayStatus("Microphone stopped unexpectedly. Review stored audio."); stop(); };
        segment.onstop = async () => {
          window.clearTimeout(boundaryTimer);
          finalSegmentPending = false;
          const blob = new Blob(chunks, { type: segment.mimeType || "audio/mp4" });
          const elapsed = Math.max(0, Math.min(SEGMENT_MS, performance.now() - thisSegmentStarted));
          if (!blob.size) diagnostic("Empty recording segment");
          // Start listening again before waiting for transcription or judgment.
          const row = {id:crypto.randomUUID(), meetingId:sessionId, at:Date.now(), audio:blob};
          if (blob.size) pendingWrites++;
          if (!ended && valid()) { try { beginSegment(); } catch { diagnostic("Recorder restart failed"); stop(); } }
          if (blob.size) {
            try { await saveAudio(row); if (valid()) { setBackupAvailable(true); setStoredCount(n => n + 1); setStoredMs(n => n + elapsed); setAudioStatus("Completed audio segments committed to local storage."); if (!ended) queue.add(row); } }
            catch { storageFailed = true; diagnostic("Audio storage failed"); emergencyAudio.current.push(row); if (valid()) { setBackupAvailable(true); setAudioStatus("A segment could not be saved locally. Keep this page open and download the audio ZIP."); stop(); } }
            finally { pendingWrites--; }
          }
          void finishLocally();
        };
        segment.start();
        finalSegmentPending = true;
        captureHealth();
        boundaryTimer = window.setTimeout(() => { if (segment.state === "recording") segment.stop(); }, SEGMENT_MS);
      }
      function stop() {
        if (ended) return;
        ended = true;
        if (valid()) finishTimer = window.setTimeout(() => {
          if (!valid()) return;
          closed = true;
          window.clearTimeout(retryTimer);
          queue.cancel(); requests.abort();
          control.current = null;
          setFinishing(false); setRetry(false); setRecoverable(true);
          callbacks.current.onActive(false);
          sayStatus("Saving timed out. Check saved segments.");
          setAudioStatus("Final audio unverified. Keep this page open. Export available segments and check recovery.");
        }, 15000);
        setMobileCues(false);
        latestCue.current = "Meeting ended."; setCueText(""); renderSidecar();
        window.clearInterval(interval); window.clearTimeout(boundaryTimer);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline);
        diagnostic("Recording stopped"); if (valid()) setCaptureStatus("Microphone stopped");
        void wake?.release();
        if (capture?.state === "recording") { finalSegmentPending = true; capture.stop(); }
        recordingStream.getTracks().forEach(t => t.stop());
        source.disconnect(); void audioContext.close();
        if (valid()) { setActive(false); setFinishing(true); setRetry(false); sayStatus("Saving final audio locally…"); void finishLocally(); }
      }
      function dispose() { disposed = true; window.clearTimeout(finishTimer); window.clearTimeout(retryTimer); stop(); queue.cancel(); requests.abort(); }
      control.current = { stop, dispose, retry: () => { window.clearTimeout(retryTimer); retryTimer = 0; queue.retry(); } };
      recordingStream.getTracks().forEach(track => { track.onmute = () => { diagnostic("Microphone muted"); captureHealth(); }; track.onunmute = () => { diagnostic("Microphone unmuted"); captureHealth(); }; track.onended = () => { if (!ended) { diagnostic("Microphone disconnected"); stop(); sayStatus("Microphone disconnected. Review stored audio."); } }; });
      // Archive the previous transcript before replacing the current draft.
      // If storage fails, refuse to start rather than lose the previous meeting.
      const previous = window.localStorage.getItem(MEETING_DRAFT_KEY);
      if (previous) {
        const archiveId = meetingId.current && meetingId.current !== "legacy" ? meetingId.current : "legacy-" + crypto.randomUUID();
        window.localStorage.setItem("savannah-meeting-archive-" + archiveId, previous);
      }
      meetingId.current = sessionId;
      startedAt.current = new Date().toISOString();
      window.localStorage.setItem(MEETING_DRAFT_KEY, JSON.stringify({ id: meetingId.current, startedAt: startedAt.current, words: [] }));
      meetingWords.current = [];
      setWordsReady(false);
      setPreview("");
      setSaveStatus("New meeting · empty transcript.");
      diagnostic("Recording started");
      beginSegment();
      interval = window.setInterval(() => {
        if (ended || !valid()) return;
        // Preserve human audio even while Savannah speaks; echo cancellation is best effort.
        tracks.forEach(track => { if (!track.enabled) track.enabled = true; });
        captureHealth();
        if (!capture || capture.state !== "recording" || callbacks.current.speaking) return;
        analyser.getFloatTimeDomainData(samples);
        let power = 0;
        for (const sample of samples) power += sample * sample;
        const now = performance.now();
        if (Math.sqrt(power / samples.length) > 0.018) { speechFrames++; silenceAt = 0; }
        else if (speechFrames >= 5) {
          if (!silenceAt) silenceAt = now;
          if (now - silenceAt > 1800 && now - segmentStarted > 2500) capture.stop();
        }
      }, 80);
      setActive(true);
      sayStatus("Meeting listening is active.");
    } catch (error) {
      control.current?.dispose(); control.current = null;
      stream?.getTracks().forEach(t => t.stop()); void context?.close();
      if (mounted.current) { callbacks.current.onActive(false); setStatus(error instanceof Error ? error.message : "Could not open the meeting microphone."); }
    } finally { if (mounted.current) setOpening(false); }
  }

  async function copyTranscript() {
    try { await navigator.clipboard.writeText(meetingWords.current.join("\n")); setHandoffStatus("Transcript copied."); }
    catch { setHandoffStatus("Copy unavailable. Select the transcript below or download it."); }
  }

  return <section className="meeting-listener" aria-label="Meeting listening">
    {!active && !opening && !finishing && !review && <label><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> Everyone has agreed to transcription.</label>}
    {!review && <div className="primary-actions"><button className="primary" type="button" onClick={() => active ? control.current?.stop() : void start()} disabled={opening || (!active && (props.unavailable || exporting || finishing || !consent || recoverable || !vaultReady || emergencyAudio.current.length > 0))}>{opening ? "Opening…" : active ? "End meeting" : finishing ? "Saving…" : "Start meeting"}</button></div>}
    {active && mobileCues && <button type="button" onClick={() => setMobileCues(false)}>← Back to Savannah</button>}
    {active && <><p className="cue" aria-live="polite">{captureStatus}</p>{cueText && <p>{cueText}</p>}{cueText && <button type="button" onClick={() => {setCueText(""); latestCue.current=""; renderSidecar();}}>Dismiss</button>}{!mobileCues && <button type="button" onClick={openSidecar}>Live cues</button>}</>}
    {recoverable && !active && !finishing && <button type="button" onClick={() => void recoverAudio()} disabled={!consent}>Recover saved audio</button>}
    {backupAvailable && !active && <button type="button" disabled={exporting} onClick={() => void downloadAudioBackup()}>{exporting ? "Preparing ZIP…" : finishing ? "Export saved segments so far" : "Download all available audio (.zip)"}</button>}
    {(active || finishing) && <><p role="status">Saved on this device: {storedCount} segments · approximately {Math.floor(storedMs / 60000)}:{String(Math.floor(storedMs / 1000) % 60).padStart(2,"0")} of segment time (not verified audio duration).</p><p>Transcription: {retry ? "Reconnecting automatically" : pendingCount ? `${pendingCount} segments pending` : "No pending segments"}</p></>}
    {audioStatus && <p role="status">{audioStatus}</p>}
    {diagnostics.length > 0 && !active && <details><summary>Technical diagnostics</summary><pre>{diagnostics.join("\n")}</pre></details>}
    {retry && <button type="button" onClick={() => control.current?.retry()}>Retry connection</button>}
    {!active && !opening && !finishing && wordsReady && !review && <button type="button" onClick={() => setReview(true)}>Review meeting</button>}
    {review && !active && !finishing && <><button type="button" className="primary" onClick={() => void copyTranscript()}>Copy transcript</button><details><summary>More meeting actions</summary><div>
      <button type="button" onClick={() => downloadTranscript()}>Download TXT</button>
      <button type="button" onClick={() => downloadTranscript("md")}>Download Markdown</button>
      <button type="button" onClick={() => {const enable=!recallEnabled; callbacks.current.onRecall(enable ? meetingWords.current.join("\n") : ""); setRecallEnabled(enable);}}>{recallEnabled ? "Remove meeting context" : "Use meeting in chat"}</button>
      <button type="button" onClick={performAutopsy}>Perform autopsy ↗</button>
      </div></details><pre tabIndex={0} aria-label="Meeting transcript">{preview}</pre><button type="button" onClick={() => setReview(false)}>Back</button></>}
    {recallEnabled && <p role="status">Meeting context enabled for chat.</p>}
    {sidecarStatus && active && <p role="status">{sidecarStatus}</p>}
    {handoffStatus && review && <p role="status">{handoffStatus}</p>}
    <p role="status">{active || opening || finishing || retry ? status : wordsReady ? saveStatus : status}</p>
    {saveStatus.startsWith("SAVE FAILED") && <p role="alert">{saveStatus}</p>}
    <small>{active ? "Keep this page open. Recording can pause when iOS suspends the browser." : "Audio is sent for transcription with participant consent."}</small>
    <style jsx>{`
      .meeting-listener { flex-shrink:0; padding:9px 14px; background:#eeeae1; border-top:1px solid #c9c2b9; color:#292521; }
      .meeting-listener div { display:flex; flex-wrap:wrap; gap:8px; }
      pre { white-space:pre-wrap; overflow:auto; max-height:45vh; font:16px/1.5 Arial,sans-serif; user-select:text; -webkit-user-select:text; } .cue { font:600 32px/1.2 system-ui; } .primary { background:#292521; color:#f3f0e8; width:100%; } .primary-actions { margin:12px 0; }
      label, summary { font:12px/1.5 Arial,sans-serif; }
      button { border:1px solid #5f584e; background:transparent; min-height:44px; padding:12px 16px; font:600 14px Arial,sans-serif; letter-spacing:.09em; cursor:pointer; }
      button:disabled { opacity:.45; cursor:default; }
      p { font:12px/1.4 Arial,sans-serif; margin:6px 0 3px; }
      small { display:block; font:9px/1.4 Arial,sans-serif; letter-spacing:.035em; color:#6d6559; }
    `}</style>
  </section>;
}
