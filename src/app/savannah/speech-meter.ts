// Silence detection is optional. MediaRecorder captures the microphone directly.
export function openSpeechMeter(stream: MediaStream) {
  let context: AudioContext | undefined;
  let source: MediaStreamAudioSourceNode | undefined;
  function close() {
    source?.disconnect();
    source = undefined;
    if (context && context.state !== "closed") void context.close().catch(() => {});
    context = undefined;
  }
  try {
    context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    void context.resume().catch(() => {});
    const samples = new Float32Array(analyser.fftSize);
    return {
      close,
      level() {
        if (context?.state !== "running") return null;
        analyser.getFloatTimeDomainData(samples);
        let power = 0;
        for (const sample of samples) power += sample * sample;
        return Math.sqrt(power / samples.length);
      },
    };
  } catch {
    close();
    return null;
  }
}
