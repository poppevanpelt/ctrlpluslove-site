import test from "node:test";
import assert from "node:assert/strict";
import { audioTranscript, type AudioSegment } from "../src/app/savannah/audio-vault.ts";
import { audioExtension, pcm16, waveFile, reconstructAudio, transcribeSegment, recoverSegments, settleSegment, SegmentTranscriptionError } from "../src/app/savannah/meeting-audio.ts";
import { MeetingQueue } from "../src/app/savannah/meeting-queue.ts";
import { POST } from "../src/app/api/savannah-transcribe/route.ts";

const row = (n: number): AudioSegment => ({ id:String(n), meetingId:"synthetic", at:n, sequence:n, audio:new Blob([new Uint8Array([n])], {type:"audio/mp4"}) });
const tick = () => new Promise(resolve => setImmediate(resolve));

test("silence is a successful receipt and a permanently rejected segment cannot block later speech", async () => {
  const saved: AudioSegment[] = [];
  const signal = new AbortController().signal;
  const queue = new MeetingQueue<AudioSegment>(async r => {
    saved.push(await settleSegment(r,signal,async item => {
      if (item.id === "1") return "";
      if (item.id === "2") throw new SegmentTranscriptionError(415);
      return "later speech";
    }));
  },()=>{});
  [1,2,3].forEach(n => queue.add(row(n))); await tick();
  assert.equal(queue.pending,0); assert.equal(queue.paused,false);
  assert.equal(saved[0].text,"");
  assert.match(saved[1].transcriptionError || "",/415/);
  assert.equal(saved[1].text,undefined);
  assert.equal(saved[1].audio.size,1);
  assert.equal(saved[2].text,"later speech");
  assert.deepEqual(audioTranscript(saved.reverse()),["[Audio retained — transcription failed]","later speech"]);
});

test("recovery continues past a rejected file and preserves ordered pending markers", async () => {
  const rows = [row(1),row(2),row(3),row(4)];
  const saved = new Map<string,AudioSegment>();
  let failed = false;
  await assert.rejects(recoverSegments(rows,new AbortController().signal,async receipt=>{saved.set(receipt.id,receipt);},()=>{},false,async r=>{
    if(r.id==="2") throw new SegmentTranscriptionError(415);
    if(r.id==="3") throw new SegmentTranscriptionError(502);
    return "one";
  }),/502/);
  const resumed=rows.map(r=>saved.get(r.id) ?? r);
  assert.deepEqual(audioTranscript(resumed),["one","[Audio retained — transcription failed]","[Audio retained — transcription pending]","[Audio retained — transcription pending]"]);
  const called:string[]=[];
  await recoverSegments(resumed,new AbortController().signal,async receipt=>{saved.set(receipt.id,receipt);},()=>{},false,async r=>{called.push(r.id); failed=true; return "speech "+r.id;});
  assert.equal(failed,true);
  assert.deepEqual(called,["3","4"]);
  assert.deepEqual(audioTranscript([...saved.values()]),["one","[Audio retained — transcription failed]","speech 3","speech 4"]);
  const retry:string[]=[];
  await recoverSegments([...saved.values()],new AbortController().signal,async receipt=>{saved.set(receipt.id,receipt);},()=>{},true,async r=>{retry.push(r.id);return "recovered";});
  assert.deepEqual(retry,["2"]);
  assert.deepEqual(audioTranscript([...saved.values()]),["one","recovered","speech 3","speech 4"]);
});

test("cancelled recovery never uploads or saves a receipt for a later segment",async()=>{
  const controller=new AbortController();
  const saved:AudioSegment[]=[];
  const called:string[]=[];
  await assert.rejects(recoverSegments([row(1),row(2)],controller.signal,async r=>{saved.push(r);},()=>{},false,async r=>{called.push(r.id);controller.abort();return "text";}),/abort/i);
  assert.deepEqual(called,["1"]); assert.equal(saved.length,0);
});

test("WAV header, resampled stereo mix and original container extension", async()=>{
  const pcm=pcm16([new Float32Array([1,0,-1,0]),new Float32Array([1,0,-1,0])],32000);
  const wav=waveFile([pcm]); const bytes=await wav.arrayBuffer(); const view=new DataView(bytes);
  assert.equal(wav.type,"audio/wav");
  assert.equal(new TextDecoder().decode(bytes.slice(0,4)),"RIFF");
  assert.equal(view.getUint32(24,true),16000);
  assert.equal(view.getUint16(22,true),1);
  assert.equal(view.getUint32(40,true),4);
  assert.equal(view.getInt16(44,true),32767);
  assert.equal(view.getInt16(46,true),-32768);
  assert.equal(audioExtension("audio/mp4;codecs=opus"),"m4a");
  assert.equal(audioExtension("audio/webm;codecs=opus"),"webm");
  assert.equal(audioExtension("audio/ogg"),"ogg");
});

test("local WAV reconstruction orders segments and never uploads, even on decode failure", async t=>{
  const original=globalThis.OfflineAudioContext;
  class MockContext {
    async decodeAudioData(buf:ArrayBuffer) {
      const n=new Uint8Array(buf)[0]; if(n===9) throw new Error("bad media");
      return {numberOfChannels:1,sampleRate:16000,getChannelData:()=>new Float32Array([n/10,n/10])};
    }
  }
  Object.defineProperty(globalThis,"OfflineAudioContext",{configurable:true,writable:true,value:MockContext});
  t.after(()=>{if(original===undefined) Reflect.deleteProperty(globalThis,"OfflineAudioContext"); else Object.defineProperty(globalThis,"OfflineAudioContext",{configurable:true,writable:true,value:original});});
  const fetch=t.mock.method(globalThis,"fetch",()=>{throw new Error("unexpected network");});
  const result=await reconstructAudio([row(3),row(1),row(2),row(2)]);
  const view=new DataView(await result.blob.arrayBuffer());
  assert.equal(view.getUint32(40,true),12);
  assert.equal(result.seconds,6/16000);
  assert.equal(view.getInt16(44,true),3276);
  assert.equal(view.getInt16(48,true),6553);
  assert.equal(view.getInt16(52,true),9830);
  await assert.rejects(reconstructAudio([row(1),row(9),row(2)]),/could not be decoded/);
  assert.equal(fetch.mock.callCount(),0);
});

test("transcription client uploads meeting purpose and original media if standard WAV conversion is unavailable",async t=>{
  // Node has no OfflineAudioContext. Synthetic media only; all requests mocked.
  const source=row(1);
  t.mock.method(globalThis,"fetch",async (_url: RequestInfo | URL, init?: RequestInit)=>{
    const form=init?.body as FormData;
    assert.equal(form.get("purpose"),"meeting");
    const file=form.get("audio") as File;
    assert.equal(file.name,"meeting.m4a"); assert.equal(file.size,source.audio.size);
    return Response.json({text:""});
  });
  assert.equal(await transcribeSegment(source,new AbortController().signal),"");
});

test("API distinguishes valid meeting silence from one-shot voice silence and provider errors",async t=>{
  const previous=process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY="synthetic-test-key";
  t.after(()=>{if(previous===undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY=previous;});
  let upstream=()=>Response.json({text:"  "});
  const mock=t.mock.method(globalThis,"fetch",async()=>upstream());
  const request = (meeting:boolean)=>{
    const form=new FormData(); form.append("audio",new Blob(["synthetic"],{type:"audio/wav"}),"test.wav");
    if(meeting) form.append("purpose","meeting");
    return new Request("https://test.invalid/api/savannah-transcribe",{method:"POST",body:form});
  };
  let result=await POST(request(true)); assert.equal(result.status,200); assert.deepEqual(await result.json(),{text:""});
  result=await POST(request(false)); assert.equal(result.status,422);
  upstream=()=>Response.json({}, {status:415}); result=await POST(request(true)); assert.equal(result.status,415);
  upstream=()=>Response.json({}, {status:429}); result=await POST(request(true)); assert.equal(result.status,502);
  upstream=()=>Response.json({unexpected:true}); result=await POST(request(true)); assert.equal(result.status,502);
  assert.equal(mock.mock.callCount(),5);
});
