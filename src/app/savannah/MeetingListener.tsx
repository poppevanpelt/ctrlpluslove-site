"use client";

import { useEffect, useRef, useState } from "react";
import { openSpeechMeter } from "./speech-meter";
import { MeetingQueue } from "./meeting-queue";
import { saveAudio, readAudio, checkAudioVault, compareAudioSegments, audioTranscript, type AudioSegment } from "./audio-vault";
import { audioExtension, reconstructAudio, recoverSegments, settleSegment, SegmentTranscriptionError } from "./meeting-audio";

// Each segment is a complete media file; arbitrary MediaRecorder timeslices
// cannot reliably be decoded on their own, particularly on Safari.
const SEGMENT_MS = 5000;

const MEETING_DRAFT_KEY = 'savannah-meeting-transcript-v1';
type Props = { unavailable: boolean; speaking: boolean; onTranscript: (text: string) => void; onRecall: (text: string) => void; onFlag: (text: string) => void; onActive: (active: boolean) => void };

// ZIP32, stored entries. Keep the original standalone Safari containers intact.
async function audioArchive(rows: AudioSegment[]) {
  const segments = [...new Map(rows.map(row => [row.id, row])).values()]
    .sort(compareAudioSegments);
  if (!segments.length || segments.length >= 65534) throw new Error("Invalid segment count");
  const table = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let i=0; i<8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    return value;
  });
  const entries = segments.map((row,index) => ({
    name:String(index+1).padStart(5,"0") + "." + audioExtension(row.audio.type), data:row.audio,
  }));
  const manifest = { version:1, note:"Capture clock data is approximate; gaps cannot be excluded.",
    segments:segments.map((row,index) => ({file:entries[index].name, id:row.id, sequence:row.sequence,
      startedAt:row.startedAt, endedAt:row.endedAt, captureMs:row.captureMs, savedAt:row.at, mime:row.audio.type,
      bytes:row.audio.size, transcription:row.text !== undefined ? "processed" : row.transcriptionError ? "rejected" : "pending"})) };
  entries.push({name:"manifest.json",data:new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"})});
  const files: BlobPart[] = [], directory: BlobPart[] = [];
  let offset = 0, size = 0;
  for (const item of entries) {
    const name = new TextEncoder().encode(item.name);
    let crc = -1;
    for (const byte of new Uint8Array(await item.data.arrayBuffer())) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(12, 33, true);
    local.setUint32(14, ~crc, true);
    local.setUint32(18, item.data.size, true);
    local.setUint32(22, item.data.size, true);
    local.setUint16(26, name.length, true);
    files.push(local.buffer, name, item.data);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer,6,26).set(new Uint8Array(local.buffer,4));
    entry.setUint32(42, offset, true);
    directory.push(entry.buffer, name);
    offset += 30 + name.length + item.data.size;
    size += 46 + name.length;
    if (offset + size >= 0xffffffff) throw new Error("Archive too large");
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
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
  const cuesEnabled = useRef(false);
  const [cuesOn, setCuesOn] = useState(false);
  function disableCues() {
    cuesEnabled.current = false; setCuesOn(false); setMobileCues(false); setSidecarStatus("");
    latestCue.current = ""; setCueText(""); renderSidecar();
    sidecar.current?.close(); sidecar.current = null;
  }
  function renderSidecar() {
    const w = sidecar.current;
    if (!w || w.closed) return;
    try {
      w.postMessage({type:"SAVANNAH_CUE",text:latestCue.current},window.location.origin);
    } catch { sidecar.current = null; }
  }
  function openSidecar() {
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches)) { cuesEnabled.current = true; setCuesOn(true); setMobileCues(true); return; }
    if (sidecar.current && !sidecar.current.closed) { sidecar.current.focus(); return; }
    const w = window.open("/savannah-sidecar.html", "_blank", "popup,width=390,height=490");
    if (!w) { setSidecarStatus("Allow pop-ups to open Sidecar."); return; }
    sidecar.current = w; cuesEnabled.current = true; setCuesOn(true);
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
  const [rejectedCount, setRejectedCount] = useState(0);
  const [recovering, setRecovering] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState("");
  const recoveryRequest = useRef<AbortController | null>(null);
  const recoveryTimer = useRef(0);
  const authorizedRecovery = useRef("");
  const [selectedId, setSelectedId] = useState("");
  const [archives, setArchives] = useState<{id:string; startedAt:string; key:string}[]>([]);
  const [loadingSession, setLoadingSession] = useState(false);
  const [recording, setRecording] = useState<{url:string; seconds:number} | null>(null);
  const [reconstructionStatus, setReconstructionStatus] = useState("");
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const emergencyAudio = useRef<AudioSegment[]>([]);
  const [backupAvailable, setBackupAvailable] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Transcript not yet saved.");
  function refreshArchives() {
    const found: {id:string; startedAt:string; key:string}[] = [];
    for (let i=0; i<localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith("savannah-meeting-archive-")) continue;
      try {
        const draft = JSON.parse(localStorage.getItem(key) || "{}");
        const id = typeof draft.id === "string" ? draft.id : "legacy";
        if (!found.some(item => item.id === id)) found.push({id, key, startedAt: typeof draft.startedAt === "string" ? draft.startedAt : ""});
      } catch { /* An invalid archive must not hide other recordings. */ }
    }
    setArchives(found.sort((a,b) => b.startedAt.localeCompare(a.startedAt)));
  }
  function archiveCurrent() {
    const previous = localStorage.getItem(MEETING_DRAFT_KEY);
    if (previous && meetingId.current) localStorage.setItem("savannah-meeting-archive-" + meetingId.current, previous);
  }
  function applyRows(rows: AudioSegment[], preserveDraft = false) {
    const pending = rows.filter(row => row.text === undefined && !row.transcriptionError).length;
    const rejected = rows.filter(row => row.text === undefined && row.transcriptionError).length;
    setStoredCount(rows.length); setPendingCount(pending); setRejectedCount(rejected);
    setRecoverable(pending + rejected > 0);
    setBackupAvailable(rows.length > 0 || emergencyAudio.current.some(row => row.meetingId === meetingId.current));
    if (rows.length || !preserveDraft) {
      meetingWords.current = audioTranscript(rows);
      saveTranscript(meetingWords.current);
      setWordsReady(meetingWords.current.length > 0);
    }
    return {pending,rejected};
  }
  async function restoreDraft(saved: string) {
    const data = JSON.parse(saved) as { words?: unknown; id?: string; startedAt?: string };
    if (!Array.isArray(data.words)) throw new Error("Invalid saved meeting");
    const id = data.id || "legacy";
    meetingWords.current = data.words.filter((word): word is string => typeof word === "string");
    meetingId.current = id; startedAt.current = data.startedAt || ""; setSelectedId(id);
    setPreview(meetingWords.current.join("\n")); setWordsReady(meetingWords.current.length > 0);
    setSaveStatus("Recovered transcript from this device.");
    const rows = await readAudio(id);
    try { const log=JSON.parse(localStorage.getItem("savannah-diagnostics-"+id)||"[]"); if (Array.isArray(log)) setDiagnostics(log.filter((line):line is string=>typeof line==="string").slice(-200)); } catch { /* optional diagnostics */ }
    if (!mounted.current || meetingId.current !== id) return;
    applyRows(rows,true);
    setVaultReady(true);
    setAudioStatus(rows.length ? `${rows.length} audio segments retained on this device. Recording gaps cannot be excluded.` : "No audio segments in this saved meeting.");
  }
  async function selectMeeting(id: string) {
    if (!id || id === meetingId.current || active || opening || finishing || recovering || loadingSession || emergencyAudio.current.length) return;
    pauseRecovery(); setLoadingSession(true); setConsent(false); setReview(false); setRecallEnabled(false); callbacks.current.onRecall("");
    try {
      const saved = localStorage.getItem(archives.find(item=>item.id===id)?.key || "savannah-meeting-archive-" + id);
      if (!saved) throw new Error("Saved meeting unavailable");
      archiveCurrent(); localStorage.setItem(MEETING_DRAFT_KEY,saved);
      setRecoveryStatus(""); setDiagnostics([]); setBackupAvailable(false);
      await restoreDraft(saved); refreshArchives();
    } catch { setAudioStatus("Could not load saved meeting. Keep browser data."); }
    finally { setLoadingSession(false); }
  }
  useEffect(() => {
    void (async () => {
      try {
        refreshArchives();
        const saved = localStorage.getItem(MEETING_DRAFT_KEY);
        if (saved) await restoreDraft(saved);
        else { await checkAudioVault(); if (mounted.current) setVaultReady(true); }
      } catch { if (mounted.current) setAudioStatus("Audio storage or saved meeting unavailable. Do not clear browser data."); }
    })();
    // Load the device-local draft once; do not upload on reload without consent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function saveTranscript(words: string[]): boolean {
    try {
      window.localStorage.setItem(MEETING_DRAFT_KEY, JSON.stringify({ id: meetingId.current, startedAt: startedAt.current, words, savedAt: new Date().toISOString() }));
      setSaveStatus("Transcript saved on this device.");
      setPreview(words.join("\n")); return true;
    } catch { setSaveStatus("SAVE FAILED. Download the transcript before leaving."); setPreview(words.join("\n")); return false; }
  }
  function pauseRecovery() {
    authorizedRecovery.current = "";
    window.clearTimeout(recoveryTimer.current); recoveryTimer.current = 0;
    recoveryRequest.current?.abort();
  }
  async function recoverSession(id: string, retryRejected = false) {
    if (!mounted.current || id !== meetingId.current || authorizedRecovery.current !== id || recoveryRequest.current) return;
    window.clearTimeout(recoveryTimer.current); recoveryTimer.current = 0;
    const request = new AbortController();
    recoveryRequest.current = request; setRecovering(true);
    let interrupted = false;
    try {
      if (!navigator.onLine) throw new Error("Offline");
      setRecoveryStatus("Transcribing saved audio in the background…");
      const rows = await readAudio(id);
      // The originals were already committed. Receipt writes are independent of capture.
      await recoverSegments(rows,request.signal,saveAudio,receipt => {
        if (!mounted.current || id !== meetingId.current) return;
        const index = rows.findIndex(row => row.id === receipt.id);
        if (index >= 0) rows[index] = receipt;
        applyRows(rows);
      },retryRejected);
    } catch {
      interrupted = !request.signal.aborted;
    } finally {
      if (mounted.current && id === meetingId.current) {
        try {
          const rows = await readAudio(id);
          if (!mounted.current || id !== meetingId.current) throw new Error("Meeting changed");
          const {pending,rejected} = applyRows(rows,true);
          if (request.signal.aborted || authorizedRecovery.current !== id) {
            setRecoveryStatus("Transcription paused. Original audio remains saved.");
          } else if (pending && interrupted) {
            setRecoveryStatus("Transcription unavailable. Saved audio is safe; retrying automatically.");
            recoveryTimer.current = window.setTimeout(() => { recoveryTimer.current = 0; void recoverSession(id); },30000);
          } else {
            authorizedRecovery.current = "";
            setRecoveryStatus(rejected ? `${rejected} segments could not be transcribed. Originals retained; review the transcript gaps or retry.` : "Saved segments processed. Capture gaps cannot be excluded.");
          }
        } catch { if (mounted.current && id === meetingId.current) setRecoveryStatus("Could not verify saved receipts. Keep this page open and export the originals."); }
        finally { if (mounted.current && id === meetingId.current) setRecovering(false); }
      }
      if (recoveryRequest.current === request) recoveryRequest.current = null;
    }
  }
  function recoverAudio() {
    if (active || opening || finishing || recovering || !recoverable || !consent) return;
    setConsent(false); authorizedRecovery.current = meetingId.current;
    void recoverSession(meetingId.current,true);
  }
  // Recover a consented, ended meeting as connectivity returns, even if an earlier
  // request failed. The authorization is deliberately memory-only across reloads.
  useEffect(() => {
    const online = () => { const id=authorizedRecovery.current; if (id) void recoverSession(id); };
    window.addEventListener("online",online);
    return () => { window.removeEventListener("online",online); pauseRecovery(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Reconstruct from the local originals only, independently of transcription.
  useEffect(() => {
    setRecording(null); setReconstructionStatus("");
    if (!selectedId || !backupAvailable || active || opening || finishing || loadingSession) return;
    const request = new AbortController();
    let url = "";
    void (async () => {
      try {
        setReconstructionStatus("Preparing local recording…");
        const rows = await readAudio(selectedId);
        const result = await reconstructAudio([...rows,...emergencyAudio.current.filter(row => row.meetingId === selectedId)],
          (done,total) => { if (!request.signal.aborted) setReconstructionStatus(`Preparing local recording: ${done}/${total}`); },request.signal);
        if (request.signal.aborted) return;
        url = URL.createObjectURL(result.blob);
        setRecording({url,seconds:result.seconds}); setReconstructionStatus("Playable speech-quality WAV prepared. Original audio remains in the ZIP; capture gaps cannot be excluded.");
      } catch (error) { if (!request.signal.aborted) setReconstructionStatus(`Local WAV unavailable: ${error instanceof Error ? error.message : "decode failed"} Download the original ZIP.`); }
    })();
    return () => { request.abort(); if (url) URL.revokeObjectURL(url); };
  },[selectedId,backupAvailable,active,opening,finishing,loadingSession]);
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
    if (opening || active || finishing || recovering || loadingSession || control.current || props.unavailable || !consent || !vaultReady || emergencyAudio.current.length > 0) return;
    pauseRecovery(); setRecoveryStatus(""); disableCues();
    latestCue.current = ""; setCueText(""); setReview(false); renderSidecar();
    callbacks.current.onRecall(""); setRecallEnabled(false); setConsent(false);
    setOpening(true);
    callbacks.current.onActive(true);
    setRetry(false);
    setCaptureStatus("Opening microphone");
    // Preserve the previous session before starting a separate recording.
    setHandoffStatus("");
    setStatus("Opening meeting microphone…");
    const token = ++generation.current;
    let stream: MediaStream | null = null;
    let meter: ReturnType<typeof openSpeechMeter> = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Meeting microphone is unavailable in this browser.");
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!mounted.current || token !== generation.current) { stream.getTracks().forEach(t => t.stop()); return; }
      meter = openSpeechMeter(stream);
      const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(type => MediaRecorder.isTypeSupported(type));
      const tracks = stream.getAudioTracks();
      const recordingStream = stream;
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
      let sequence = 0;
      let pendingWrites = 0;
      let writeTail: Promise<void> = Promise.resolve();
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
        if (!cuesEnabled.current || judgmentRunning || ended || accumulated.length - analyzedLength < 150 || Date.now() - lastAnalysis < 30000 || Date.now() - lastFlag < 90000) return;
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
          if (!valid() || ended || !cuesEnabled.current) return;
          analyzedLength = snapshot.length;
          if (typeof result.flag === "string" && result.flag.trim() && !flags.includes(result.flag)) {
            flags.push(result.flag); lastFlag = Date.now();
            latestCue.current = result.flag; setCueText(result.flag); renderSidecar();
          }
        } catch { if (valid() && !ended && cuesEnabled.current) setSidecarStatus("Live cues unavailable; recording continues."); } finally { judgmentRunning = false; }
      }
      const queue = new MeetingQueue<AudioSegment>(async row => {
        if (!valid()) return;
        let receipt: AudioSegment;
        try { receipt = await settleSegment(row,requests.signal); }
        catch (error) { if (valid() && !closed) diagnostic(error instanceof SegmentTranscriptionError ? error.message : "Transcription request interrupted or timed out"); throw error; }
        if (!valid() || closed) return;
        inFlightReceipt = true;
        try { await saveAudio(receipt); } finally { inFlightReceipt = false; }
        if (!valid() || closed) return;
        if (receipt.transcriptionError) {
          diagnostic("Audio retained: " + receipt.transcriptionError);
          setRejectedCount(n => n+1);
          meetingWords.current.push("[Audio retained — transcription failed]");
          saveTranscript(meetingWords.current); setWordsReady(true);
          return; // permanent response recorded; the queue can continue
        }
        const text = receipt.text || "";
        if (!text) return; // a valid silent receipt is complete
        meetingWords.current.push(text);
        saveTranscript(meetingWords.current); // receipts remain durable in IndexedDB even if draft storage is full
        setWordsReady(true);
        callbacks.current.onTranscript(text);
        accumulated += "\n" + text;
        // Keep a bounded working window; the visible transcript keeps all turns.
        if (accumulated.length > 24000) { accumulated = accumulated.slice(-18000); analyzedLength = 0; }
        void judge();
      }, (pending, blocked) => {
        if (!valid() || closed) return;
        if (ended) { void finishLocally(); return; }
        setRetry(blocked); setPendingCount(pending); if (blocked) setSidecarStatus(cuesEnabled.current ? "Live cues paused: transcription interrupted." : "");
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
          const {pending,rejected} = applyRows(rows);
          setAudioStatus(storageFailed ? "Some audio could not be stored. Keep this page open and download the audio ZIP." : rows.length === 0 ? "No audio was saved for this meeting." : "Completed segments saved on this device. Recording gaps cannot be excluded.");
          if (!storageFailed && pending) {
            // End meeting ends the mic, not the consented transcription backlog.
            authorizedRecovery.current = sessionId;
            void recoverSession(sessionId);
          } else if (rejected) setRecoveryStatus(`${rejected} segments rejected. Originals retained; review or retry.`);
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
        const thisSequence = ++sequence;
        const thisStartedAt = Date.now();
        const segment = new MediaRecorder(recordingStream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 });
        capture = segment;
        segment.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        segment.onerror = () => { diagnostic("MediaRecorder error"); sayStatus("Microphone stopped unexpectedly. Review stored audio."); stop(); };
        segment.onstop = async () => {
          window.clearTimeout(boundaryTimer);
          finalSegmentPending = false;
          const blob = new Blob(chunks, { type: segment.mimeType || "audio/mp4" });
          const elapsed = Math.max(0, performance.now() - thisSegmentStarted);
          if (!blob.size) diagnostic("Empty recording segment");
          // Start listening again before waiting for transcription or judgment.
          const endedAt = Date.now();
          const row = {id:crypto.randomUUID(), meetingId:sessionId, at:endedAt, sequence:thisSequence, startedAt:thisStartedAt, endedAt, captureMs:elapsed, audio:blob};
          if (blob.size) pendingWrites++;
          if (!ended && valid()) { try { beginSegment(); } catch { diagnostic("Recorder restart failed"); stop(); } }
          if (blob.size) {
            try { const write = writeTail.then(() => saveAudio(row)); writeTail = write.catch(() => {}); await write; if (valid()) { setBackupAvailable(true); setStoredCount(n => n + 1); setStoredMs(n => n + elapsed); setAudioStatus("Completed audio segments committed to local storage."); if (!ended) queue.add(row); } }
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
        disableCues();
        window.clearInterval(interval); window.clearTimeout(boundaryTimer);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline);
        diagnostic("Recording stopped"); if (valid()) setCaptureStatus("Microphone stopped");
        void wake?.release();
        if (capture?.state === "recording") { finalSegmentPending = true; capture.stop(); }
        recordingStream.getTracks().forEach(t => t.stop());
        meter?.close();
        if (valid()) { setActive(false); setFinishing(true); setRetry(false); sayStatus("Saving final audio locally…"); void finishLocally(); }
      }
      function dispose() { disposed = true; window.clearTimeout(finishTimer); window.clearTimeout(retryTimer); stop(); queue.cancel(); requests.abort(); }
      control.current = { stop, dispose, retry: () => { window.clearTimeout(retryTimer); retryTimer = 0; queue.retry(); } };
      recordingStream.getTracks().forEach(track => { track.onmute = () => { diagnostic("Microphone muted"); captureHealth(); }; track.onunmute = () => { diagnostic("Microphone unmuted"); captureHealth(); }; track.onended = () => { if (!ended) { diagnostic("Microphone disconnected"); stop(); sayStatus("Microphone disconnected. Review stored audio."); } }; });
      // Archive the previous transcript before replacing the current draft.
      // If storage fails, refuse to start rather than lose the previous meeting.
      archiveCurrent();
      const newStartedAt = new Date().toISOString();
      window.localStorage.setItem(MEETING_DRAFT_KEY, JSON.stringify({ id:sessionId, startedAt:newStartedAt, words:[] }));
      meetingId.current = sessionId; startedAt.current = newStartedAt; setSelectedId(sessionId);
      refreshArchives(); setRecoverable(false); setBackupAvailable(false);
      setStoredMs(0); setStoredCount(0); setPendingCount(0); setRejectedCount(0); setDiagnostics([]); setAudioStatus("");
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
        const level = meter?.level();
        if (level == null) return;
        const now = performance.now();
        if (level > 0.018) { speechFrames++; silenceAt = 0; }
        else if (speechFrames >= 5) {
          if (!silenceAt) silenceAt = now;
          if (now - silenceAt > 1800 && now - segmentStarted > 2500) capture.stop();
        }
      }, 80);
      setActive(true);
      sayStatus("Meeting listening is active.");
    } catch (error) {
      control.current?.dispose(); control.current = null;
      stream?.getTracks().forEach(t => t.stop()); meter?.close();
      if (mounted.current) { callbacks.current.onActive(false); setStatus(error instanceof Error ? error.message : "Could not open the meeting microphone."); }
    } finally { if (mounted.current) setOpening(false); }
  }

  async function copyTranscript() {
    try { await navigator.clipboard.writeText(meetingWords.current.join("\n")); setHandoffStatus("Transcript copied."); }
    catch { setHandoffStatus("Copy unavailable. Select the transcript below or download it."); }
  }

  return <section className="meeting-listener" aria-label="Meeting listening">
    {!active && !opening && !finishing && !review && <label><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> Everyone has agreed to recording and transcription.</label>}
    {!review && <div className="primary-actions"><button className="primary" type="button" onClick={() => active ? control.current?.stop() : void start()} disabled={opening || (!active && (props.unavailable || exporting || finishing || recovering || loadingSession || !consent || !vaultReady || emergencyAudio.current.length > 0))}>{opening ? "Opening…" : active ? "End meeting" : finishing ? "Saving…" : "Start meeting"}</button></div>}
    {active && mobileCues && <button type="button" onClick={() => setMobileCues(false)}>← Back to Savannah</button>}
    {active && <><p className="cue" aria-live="polite">{captureStatus}</p>{cueText && <p>{cueText}</p>}{cueText && <button type="button" onClick={() => {setCueText(""); latestCue.current=""; renderSidecar();}}>Dismiss</button>}{!mobileCues && <button type="button" onClick={cuesOn ? disableCues : openSidecar}>{cuesOn ? "Turn off live cues" : "Enable live cues"}</button>}</>}
    {!active && !opening && !finishing && archives.some(item => item.id !== selectedId) && <label>Saved meetings <select value={selectedId} disabled={recovering || loadingSession || exporting || emergencyAudio.current.length > 0} onChange={event => void selectMeeting(event.target.value)}><option value={selectedId}>Current meeting</option>{archives.filter(item => item.id !== selectedId).map(item => <option key={item.id} value={item.id}>{item.startedAt ? new Date(item.startedAt).toLocaleString() : item.id}</option>)}</select></label>}
    {recoverable && !active && !finishing && !recovering && !authorizedRecovery.current && <button type="button" onClick={recoverAudio} disabled={!consent || loadingSession}>Transcribe saved audio</button>}
    {!active && (recovering || authorizedRecovery.current) && <button type="button" onClick={() => {pauseRecovery(); setRecoveryStatus("Transcription paused. Audio remains saved.");}}>Pause transcription</button>}
    {!active && reconstructionStatus && <p role="status">{reconstructionStatus}</p>}
    {!active && recording && <div className="recording-player"><audio controls src={recording.url} preload="metadata"/><a download={`savannah-${selectedId}.wav`} href={recording.url}>Download WAV ({Math.floor(recording.seconds/60)}:{String(Math.floor(recording.seconds%60)).padStart(2,"0")})</a></div>}
    {backupAvailable && !active && <button type="button" disabled={exporting} onClick={() => void downloadAudioBackup()}>{exporting ? "Preparing ZIP…" : finishing ? "Export saved segments so far" : "Download all available audio (.zip)"}</button>}
    {(active || finishing || storedCount > 0) && <><p role="status">Local storage: {storedCount} segments saved{active || finishing ? ` · ${Math.floor(storedMs/60000)}:${String(Math.floor(storedMs/1000)%60).padStart(2,"0")} capture interval (not decoded duration)` : ""}.</p><p>Upload/transcription: {retry ? "Reconnecting automatically" : recovering ? "Processing saved audio" : pendingCount ? `${pendingCount} pending` : "No pending segments"}{rejectedCount > 0 ? ` · ${rejectedCount} rejected (audio retained)` : ""}</p></>}
    {recoveryStatus && <p role="status">{recoveryStatus}</p>}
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
      .meeting-listener { flex-shrink:0; max-height:65svh; overflow-y:auto; padding:9px 14px; background:#eeeae1; border-top:1px solid #c9c2b9; color:#292521; }
      .meeting-listener div { display:flex; flex-wrap:wrap; gap:8px; }
      pre { white-space:pre-wrap; overflow:auto; max-height:45vh; font:16px/1.5 Arial,sans-serif; user-select:text; -webkit-user-select:text; } .cue { font:600 32px/1.2 system-ui; } .primary { background:#292521; color:#f3f0e8; width:100%; } .primary-actions { margin:12px 0; }
      label, summary { font:12px/1.5 Arial,sans-serif; } .recording-player { align-items:center; } audio { max-width:100%; } .recording-player a { color:inherit; font:600 13px Arial,sans-serif; } select { margin:5px; max-width:100%; }
      button { border:1px solid #5f584e; background:transparent; min-height:44px; padding:12px 16px; font:600 14px Arial,sans-serif; letter-spacing:.09em; cursor:pointer; }
      button:disabled { opacity:.45; cursor:default; }
      p { font:12px/1.4 Arial,sans-serif; margin:6px 0 3px; }
      small { display:block; font:9px/1.4 Arial,sans-serif; letter-spacing:.035em; color:#6d6559; }
    `}</style>
  </section>;
}
