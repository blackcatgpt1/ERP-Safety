import { useEffect, useRef, useState } from "react";
import { Camera, Video, X, Square, RotateCcw, Check } from "lucide-react";
import "./ChatCapture.css";

const LIMIT = 4 * 1024 * 1024;
export const MEDIA_LIMIT = LIMIT;
export function captureBase64(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(",")[1]);
    reader.onerror=()=>reject(new Error("Cannot read media"));
    reader.readAsDataURL(file);
  });
}

export default function ChatCapture({ mode, onClose, onSelect }) {
  const dialog=useRef(null), live=useRef(null), stream=useRef(null), recorder=useRef(null), timer=useRef(null);
  const [ready,setReady]=useState(false), [recording,setRecording]=useState(false), [seconds,setSeconds]=useState(0);
  const [file,setFile]=useState(null), [preview,setPreview]=useState(""), [error,setError]=useState("");
  const [attempt,setAttempt]=useState(0);
  const isVideo=mode==="video";
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>{ if(el.open) el.close(); };
  },[]);
  useEffect(()=>{
    let cancelled=false, acquired;
    setReady(false); setError("");
    async function start(){
      try {
        if(!navigator.mediaDevices?.getUserMedia) throw new Error("Camera requires HTTPS or localhost");
        acquired=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:{ideal:"environment"}},audio:isVideo});
        if(cancelled){acquired.getTracks().forEach(t=>t.stop());return;}
        stream.current=acquired;
        live.current.srcObject=acquired;
        await live.current.play();
        if(!cancelled) setReady(true);
      } catch(e){if(!cancelled){ acquired?.getTracks().forEach(t=>t.stop()); setError(e.name==="NotAllowedError"?"Camera or microphone permission denied":e.message || "Cannot open camera"); }}
    }
    start();
    return ()=>{
      cancelled=true; clearInterval(timer.current);
      const r=recorder.current;
      if(r){r.onstop=null;r.ondataavailable=null;r.onerror=null;if(r.state!=="inactive")r.stop();}
      acquired?.getTracks().forEach(t=>t.stop());
      stream.current=null;
    };
  },[attempt,isVideo]);
  useEffect(()=>{
    if(!file){setPreview("");return;}
    const url=URL.createObjectURL(file);setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[file]);
  function stopCamera(){stream.current?.getTracks().forEach(t=>t.stop());setReady(false);}
  function finish(blob,ext){
    if(!blob?.size || blob.size>LIMIT){setError("Media must be 4 MB or smaller. Try again.");stopCamera();return;}
    setFile(new File([blob],(isVideo?"video-":"photo-")+Date.now()+"."+ext,{type:blob.type}));
    stopCamera();
  }
  function takePhoto(){
    const v=live.current;if(!ready||!v.videoWidth)return;
    const canvas=document.createElement("canvas");canvas.width=v.videoWidth;canvas.height=v.videoHeight;
    canvas.getContext("2d").drawImage(v,0,0);canvas.toBlob(blob=>finish(blob,"jpg"),"image/jpeg",0.85);
  }
  function stop(){const r=recorder.current;if(r?.state==="recording")r.stop();clearInterval(timer.current);setRecording(false);}
  function record(){
    if(!ready||!window.MediaRecorder){setError("Video recording is not supported by this browser");return;}
    try {
      const format=["video/webm;codecs=vp8,opus","video/webm","video/mp4"].find(t=>MediaRecorder.isTypeSupported(t));
      if(!format)throw new Error("No supported video format");
      const r=new MediaRecorder(stream.current,{mimeType:format,videoBitsPerSecond:900000,audioBitsPerSecond:64000});
      recorder.current=r;const chunks=[];let size=0;
      r.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);size+=e.data.size;if(size>=LIMIT-200000)stop();}};
      r.onstop=()=>{clearInterval(timer.current);setRecording(false);finish(new Blob(chunks,{type:r.mimeType.split(";")[0]}),format.startsWith("video/mp4")?"mp4":"webm");};
      r.onerror=()=>{clearInterval(timer.current);setRecording(false);setError("Recording failed. Please try again.");stopCamera();};
      r.start(250);setSeconds(0);setRecording(true);
      const began=Date.now();
      timer.current=setInterval(()=>{const n=Math.floor((Date.now()-began)/1000);setSeconds(n);if(n>=20)stop();},200);
    }catch(e){setError(e.message);}
  }
  function retry(){setFile(null);setSeconds(0);setAttempt(n=>n+1);}
  return <dialog ref={dialog} className="chat-capture" onCancel={e=>{e.preventDefault();onClose();}}>
    <header><strong>{isVideo?"Record video":"Take photo"}</strong><button type="button" aria-label="Close camera" onClick={onClose}><X size={21}/></button></header>
    <div className="chat-capture-screen">
      <video ref={live} autoPlay muted playsInline hidden={!!file}/>
      {preview && (isVideo?<video src={preview} controls playsInline/>:<img src={preview} alt="Captured photo"/>)}
      {recording&&<span className="chat-rec">● REC {seconds}s / 20s</span>}
    </div>
    {error&&<p role="alert">{error}</p>}
    <footer>
      {file?<><button type="button" onClick={retry}><RotateCcw size={18}/> Retake</button><button type="button" className="chat-capture-primary" onClick={()=>onSelect(file)}><Check size={18}/> Attach</button></>
        : recording?<button type="button" onClick={stop}><Square size={18}/> Stop</button>
        : <><button type="button" onClick={retry} disabled={ready}><RotateCcw size={18}/> Retry</button><button type="button" className="chat-capture-primary" disabled={!ready} onClick={isVideo?record:takePhoto}>{isVideo?<Video size={18}/>:<Camera size={18}/>} {isVideo?"Record":"Capture"}</button></>}
    </footer>
    <small>{isVideo?"Maximum 20 seconds · ":""}4 MB maximum · Review before sending</small>
  </dialog>;
}
export function CaptureButtons({disabled,onOpen}){
  return <><button type="button" disabled={disabled} title="Take photo" aria-label="Take photo" onClick={()=>onOpen("photo")}><Camera size={18}/></button><button type="button" title="Record video" aria-label="Record video" disabled={disabled} onClick={()=>onOpen("video")}><Video size={18}/></button></>;
}
