import { useEffect, useRef, useState } from "react";
import { Camera, Video, Mic, X, Square, RotateCcw, Check } from "lucide-react";
import "./ChatCapture.css";

const LIMIT = 4 * 1024 * 1024;
export const MEDIA_LIMIT = LIMIT;
export function captureBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Cannot read media"));
    reader.readAsDataURL(file);
  });
}

function VoiceWaveform({ stream, active }) {
  const canvas = useRef(null);
  const meter = useRef(null);
  const status = useRef(null);
  useEffect(() => {
    if (!active || !stream) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      status.current.textContent = "ไม่รองรับการวัดระดับเสียง";
      return;
    }
    let context,
      source,
      analyser,
      frame,
      cancelled = false;
    const history = Array(48).fill(0);
    let last = 0;
    try {
      context = new AudioContext();
      source = context.createMediaStreamSource(stream);
      analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const draw = (now) => {
        if (cancelled) return;
        analyser.getFloatTimeDomainData(samples);
        let sum = 0,
          peak = 0;
        for (const sample of samples) {
          sum += sample * sample;
          peak = Math.max(peak, Math.abs(sample));
        }
        const rms = Math.sqrt(sum / samples.length);
        const level = Math.min(
          1,
          Math.max(0, (20 * Math.log10(Math.max(rms, 0.00001)) + 60) / 60),
        );
        if (now - last >= 45) {
          history.shift();
          history.push(level);
          last = now;
        }
        const el = canvas.current;
        if (!el) return;
        const ctx = el.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, el.width, el.height);
          const step = el.width / history.length;
          history.forEach((v, i) => {
            const h = Math.max(2, v * (el.height - 8));
            ctx.fillStyle = "#a78bfa";
            ctx.fillRect(i * step + 1, (el.height - h) / 2, step - 3, h);
          });
        }
        meter.current.style.width = `${level * 100}%`;
        meter.current.style.background =
          peak >= 0.98 ? "#ef4444" : peak >= 0.8 ? "#facc15" : "#22c55e";
        status.current.textContent =
          peak >= 0.98
            ? "เสียงใกล้แตก"
            : peak >= 0.8
              ? "เสียงดัง"
              : rms < 0.015
                ? "เสียงเบา"
                : "ระดับปกติ";
        frame = requestAnimationFrame(draw);
      };
      context
        .resume()
        .then(() => {
          if (!cancelled) frame = requestAnimationFrame(draw);
        })
        .catch(() => {
          if (!cancelled)
            status.current.textContent = "ไม่สามารถวัดระดับเสียงได้";
        });
    } catch {
      status.current.textContent = "ไม่สามารถวัดระดับเสียงได้";
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      source?.disconnect();
      analyser?.disconnect();
      if (context && context.state !== "closed")
        context.close().catch(() => {});
    };
  }, [stream, active]);
  return (
    <div className="chat-voice-wave">
      <canvas
        ref={canvas}
        width={480}
        height={100}
        aria-label="คลื่นเสียงจากไมโครโฟน"
      />
      <div className="chat-voice-level">
        <span>ระดับเสียง</span>
        <div className="chat-voice-track">
          <div ref={meter} />
        </div>
        <span ref={status}>กำลังวัดเสียง</span>
      </div>
    </div>
  );
}

export default function ChatCapture({ mode, onClose, onSelect }) {
  const dialog = useRef(null),
    live = useRef(null),
    stream = useRef(null),
    recorder = useRef(null),
    timer = useRef(null);
  const [ready, setReady] = useState(false),
    [recording, setRecording] = useState(false),
    [seconds, setSeconds] = useState(0);
  const [file, setFile] = useState(null),
    [preview, setPreview] = useState(""),
    [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const isVideo = mode === "video",
    isAudio = mode === "audio";
  const maxSeconds = isAudio ? 120 : 20;
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);
  useEffect(() => {
    let cancelled = false,
      acquired;
    setReady(false);
    setError("");
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Camera requires HTTPS or localhost");
        acquired = await navigator.mediaDevices.getUserMedia(
          isAudio
            ? { audio: true, video: false }
            : {
                video: {
                  width: { ideal: 640 },
                  height: { ideal: 480 },
                  facingMode: { ideal: "environment" },
                },
                audio: isVideo,
              },
        );
        if (cancelled) {
          acquired.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.current = acquired;
        if (!isAudio) {
          live.current.srcObject = acquired;
          await live.current.play();
        }
        if (!cancelled) setReady(true);
      } catch (e) {
        if (!cancelled) {
          acquired?.getTracks().forEach((t) => t.stop());
          setError(
            e.name === "NotAllowedError"
              ? "Camera or microphone permission denied"
              : e.message || "Cannot open camera",
          );
        }
      }
    }
    start();
    return () => {
      cancelled = true;
      clearInterval(timer.current);
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        r.ondataavailable = null;
        r.onerror = null;
        if (r.state !== "inactive") r.stop();
      }
      acquired?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, [attempt, isVideo, isAudio]);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function stopCamera() {
    stream.current?.getTracks().forEach((t) => t.stop());
    setReady(false);
  }
  function finish(blob, ext) {
    if (!blob?.size || blob.size > LIMIT) {
      setError("Media must be 4 MB or smaller. Try again.");
      stopCamera();
      return;
    }
    setFile(
      new File(
        [blob],
        (isAudio ? "voice-" : isVideo ? "video-" : "photo-") +
          Date.now() +
          "." +
          ext,
        { type: blob.type },
      ),
    );
    stopCamera();
  }
  function takePhoto() {
    const v = live.current;
    if (!ready || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d").drawImage(v, 0, 0);
    canvas.toBlob((blob) => finish(blob, "jpg"), "image/jpeg", 0.85);
  }
  function stop() {
    const r = recorder.current;
    if (r?.state === "recording") r.stop();
    clearInterval(timer.current);
    setRecording(false);
    setReady(false);
  }
  function record() {
    if (!ready || !window.MediaRecorder) {
      setError("Video recording is not supported by this browser");
      return;
    }
    try {
      const format = (
        isAudio
          ? ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
          : ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]
      ).find((t) => MediaRecorder.isTypeSupported(t));
      if (!format) throw new Error("No supported video format");
      const r = new MediaRecorder(stream.current, {
        mimeType: format,
        ...(!isAudio ? { videoBitsPerSecond: 900000 } : {}),
        audioBitsPerSecond: 64000,
      });
      recorder.current = r;
      const chunks = [];
      let size = 0;
      r.ondataavailable = (e) => {
        if (e.data.size) {
          chunks.push(e.data);
          size += e.data.size;
          if (size >= LIMIT - 200000) stop();
        }
      };
      r.onstop = () => {
        clearInterval(timer.current);
        setRecording(false);
        finish(
          new Blob(chunks, { type: r.mimeType.split(";")[0] }),
          isAudio
            ? format.startsWith("audio/mp4")
              ? "m4a"
              : "weba"
            : format.startsWith("video/mp4")
              ? "mp4"
              : "webm",
        );
      };
      r.onerror = () => {
        clearInterval(timer.current);
        setRecording(false);
        setError("Recording failed. Please try again.");
        stopCamera();
      };
      r.start(250);
      setSeconds(0);
      setRecording(true);
      const began = Date.now();
      timer.current = setInterval(() => {
        const n = Math.floor((Date.now() - began) / 1000);
        setSeconds(n);
        if (n >= maxSeconds) stop();
      }, 200);
    } catch (e) {
      setError(e.message);
    }
  }
  function retry() {
    setFile(null);
    setSeconds(0);
    setAttempt((n) => n + 1);
  }
  return (
    <dialog
      ref={dialog}
      className="chat-capture"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <strong>
          {isAudio
            ? "บันทึกข้อความเสียง"
            : isVideo
              ? "Record video"
              : "Take photo"}
        </strong>
        <button type="button" aria-label="Close camera" onClick={onClose}>
          <X size={21} />
        </button>
      </header>
      <div className="chat-capture-screen">
        {isAudio ? (
          <div className="chat-voice-panel">
            <Mic size={32} />
            <p>
              {recording
                ? "กำลังบันทึกเสียง"
                : file
                  ? "ฟังเสียงก่อนส่ง"
                  : "พร้อมบันทึกเสียง"}
            </p>
            {recording && (
              <VoiceWaveform stream={stream.current} active={recording} />
            )}
          </div>
        ) : (
          <video ref={live} autoPlay muted playsInline hidden={!!file} />
        )}
        {preview &&
          (isAudio ? (
            <audio src={preview} controls style={{ width: "100%" }} />
          ) : isVideo ? (
            <video src={preview} controls playsInline />
          ) : (
            <img src={preview} alt="Captured photo" />
          ))}
        {recording && (
          <span className={isAudio ? "chat-voice-time" : "chat-rec"}>
            ● REC {seconds}s / {maxSeconds}s
          </span>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <footer>
        {file ? (
          <>
            <button type="button" onClick={retry}>
              <RotateCcw size={18} /> Retake
            </button>
            <button
              type="button"
              className="chat-capture-primary"
              onClick={() => onSelect(file)}
            >
              <Check size={18} /> Attach
            </button>
          </>
        ) : recording ? (
          <button type="button" onClick={stop}>
            <Square size={18} /> Stop
          </button>
        ) : (
          <>
            <button type="button" onClick={retry} disabled={ready}>
              <RotateCcw size={18} /> Retry
            </button>
            <button
              type="button"
              className="chat-capture-primary"
              disabled={!ready}
              onClick={isVideo || isAudio ? record : takePhoto}
            >
              {isAudio ? (
                <Mic size={18} />
              ) : isVideo ? (
                <Video size={18} />
              ) : (
                <Camera size={18} />
              )}{" "}
              {isAudio ? "บันทึกเสียง" : isVideo ? "Record" : "Capture"}
            </button>
          </>
        )}
      </footer>
      <small>
        {isAudio || isVideo ? `Maximum ${maxSeconds} seconds · ` : ""}4 MB
        maximum · Review before sending
      </small>
    </dialog>
  );
}
export function CaptureButtons({ disabled, onOpen }) {
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        title="Take photo"
        aria-label="Take photo"
        onClick={() => onOpen("photo")}
      >
        <Camera size={18} />
      </button>
      <button
        type="button"
        title="Record video"
        aria-label="Record video"
        disabled={disabled}
        onClick={() => onOpen("video")}
      >
        <Video size={18} />
      </button>
      <button
        type="button"
        title="บันทึกข้อความเสียง"
        aria-label="บันทึกข้อความเสียง"
        disabled={disabled}
        onClick={() => onOpen("audio")}
      >
        <Mic size={18} />
      </button>
    </>
  );
}
