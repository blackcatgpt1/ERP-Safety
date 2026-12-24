import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  X,
  UserRound,
  Volume2,
} from "lucide-react";
import { API_BASE } from "../../../config/api";
import "./ChatCalls.css";

const Context = createContext({
  startCall: () => {},
  busy: false,
  ready: false,
});
export const useChatCalls = () => useContext(Context);
const terminal = {
  ended: "สิ้นสุดการโทร",
  declined: "อีกฝ่ายปฏิเสธสาย",
  missed: "ไม่มีผู้รับสาย",
};
async function api(device, action, payload = {}, signal) {
  const res = await fetch(API_BASE + "/communication/calls/" + action, {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ device, ...payload }),
    signal,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success)
    throw Object.assign(
      new Error(json?.message || "ไม่สามารถติดต่อระบบโทรได้"),
      { status: res.status },
    );
  return json.data;
}
function gather(pc) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
    };
    const check = () => {
      if (pc.iceGatheringState === "complete") {
        done();
        resolve();
      }
    };
    const timer = setTimeout(() => {
      done();
      if (pc.localDescription?.sdp.includes("a=candidate:")) resolve();
      else reject(new Error("ไม่พบเส้นทางเชื่อมต่อเครือข่าย"));
    }, 12000);
    pc.addEventListener("icegatheringstatechange", check);
    check();
  });
}
function StreamElement({
  stream,
  video = false,
  muted = false,
  className = "",
}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      el.srcObject = stream || null;
      if (stream) el.play().catch(() => {});
    }
    return () => {
      if (el) el.srcObject = null;
    };
  }, [stream]);
  return video ? (
    <video ref={ref} className={className} muted={muted} playsInline autoPlay />
  ) : (
    <audio ref={ref} autoPlay muted={muted} />
  );
}

export function CallProvider({ accountId, children }) {
  const ready = Boolean(
    accountId &&
    globalThis.isSecureContext &&
    globalThis.RTCPeerConnection &&
    globalThis.navigator?.mediaDevices?.getUserMedia &&
    globalThis.crypto?.randomUUID,
  );
  const device = useRef(null),
    mounted = useRef(false),
    current = useRef(null),
    pcRef = useRef(null),
    mediaRef = useRef(null),
    operation = useRef(0),
    connectingTimer = useRef(null);
  const [call, setCall] = useState(null),
    [error, setError] = useState(""),
    [local, setLocal] = useState(null),
    [remote, setRemote] = useState(null);
  const [mic, setMic] = useState(true),
    [camera, setCamera] = useState(true),
    [seconds, setSeconds] = useState(0);
  function update(value) {
    current.current = value;
    if (mounted.current) setCall(value);
  }
  function change(patch) {
    if (current.current) update({ ...current.current, ...patch });
  }
  function cleanup() {
    operation.current++;
    clearTimeout(connectingTimer.current);
    if (pcRef.current) {
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    mediaRef.current?.getTracks().forEach((t) => t.stop());
    mediaRef.current = null;
    if (mounted.current) {
      setLocal(null);
      setRemote(null);
      setMic(true);
      setCamera(true);
      setSeconds(0);
    }
  }
  function finish(message = "", notify = false) {
    const c = current.current;
    cleanup();
    update(null);
    if (mounted.current) setError(message);
    if (notify && c?.id) {
      const action =
        c.phase === "incoming" || c.phase === "answering" ? "decline" : "end";
      api(device.current, action, { id: c.id })
        .then(() =>
          window.dispatchEvent(new Event("safety-call-history-refresh")),
        )
        .catch(() => {});
    } else if (c?.id) {
      window.dispatchEvent(new Event("safety-call-history-refresh"));
    }
  }
  function valid(op) {
    return mounted.current && op === operation.current;
  }
  async function makePeer(kind, op) {
    const config = await api(device.current, "config");
    if (!valid(op)) throw new Error("ยกเลิก");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video:
        kind === "video"
          ? {
              width: { ideal: 960 },
              height: { ideal: 540 },
              facingMode: "user",
            }
          : false,
    });
    if (!valid(op)) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error("ยกเลิก");
    }
    mediaRef.current = stream;
    setLocal(stream);
    const pc = new RTCPeerConnection({ iceServers: config.iceServers });
    pcRef.current = pc;
    const inbound = new MediaStream();
    pc.ontrack = (e) => {
      if (!valid(op)) return;
      if (!inbound.getTracks().some((t) => t.id === e.track.id))
        inbound.addTrack(e.track);
      setRemote(new MediaStream(inbound.getTracks()));
    };
    pc.onconnectionstatechange = () => {
      if (!valid(op)) return;
      if (pc.connectionState === "connected") {
        clearTimeout(connectingTimer.current);
        change({
          phase: "connected",
          connectedAt: current.current?.connectedAt || Date.now(),
        });
      }
      if (pc.connectionState === "failed")
        finish(
          "เชื่อมต่อไม่สำเร็จ กรุณาตรวจสอบเครือข่ายหรือ TURN Server",
          true,
        );
      if (pc.connectionState === "disconnected") {
        clearTimeout(connectingTimer.current);
        connectingTimer.current = setTimeout(() => {
          if (valid(op) && pc.connectionState !== "connected")
            finish("การเชื่อมต่อหลุด", true);
        }, 12000);
      }
    };
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    return pc;
  }
  function connectingDeadline(op) {
    clearTimeout(connectingTimer.current);
    if (pcRef.current?.connectionState === "connected") return;
    connectingTimer.current = setTimeout(() => {
      if (valid(op) && pcRef.current?.connectionState !== "connected")
        finish(
          "ไม่สามารถเชื่อมต่อเสียง/วิดีโอได้ อาจต้องตั้งค่า TURN Server",
          true,
        );
    }, 35000);
  }
  async function startCall(peer, kind) {
    if (!ready || current.current) return;
    const id = crypto.randomUUID(),
      op = ++operation.current;
    setError("");
    update({
      id,
      kind,
      name: peer.name || peer.username || "ผู้ติดต่อ",
      phase: "preparing",
      outgoing: true,
    });
    try {
      const pc = await makePeer(kind, op);
      await pc.setLocalDescription(await pc.createOffer());
      await gather(pc);
      if (!valid(op)) return;
      await api(device.current, "invite", {
        id,
        peerId: String(peer.id),
        kind,
        offer: pc.localDescription.sdp,
      });
      if (!valid(op)) {
        api(device.current, "end", { id }).catch(() => {});
        return;
      }
      change({ phase: "outgoing" });
    } catch (e) {
      if (valid(op))
        finish(
          e.name === "NotAllowedError"
            ? "กรุณาอนุญาตไมโครโฟนหรือกล้อง"
            : e.name === "NotFoundError"
              ? "ไม่พบไมโครโฟนหรือกล้อง"
              : e.message,
          true,
        );
    }
  }
  async function accept() {
    const c = current.current;
    if (c?.phase !== "incoming") return;
    const op = ++operation.current;
    change({ phase: "answering" });
    setError("");
    try {
      const pc = await makePeer(c.kind, op);
      await pc.setRemoteDescription({ type: "offer", sdp: c.offer });
      await pc.setLocalDescription(await pc.createAnswer());
      await gather(pc);
      if (!valid(op)) return;
      await api(device.current, "accept", {
        id: c.id,
        answer: pc.localDescription.sdp,
      });
      if (!valid(op)) {
        api(device.current, "end", { id: c.id }).catch(() => {});
        return;
      }
      if (current.current?.phase !== "connected") {
        change({ phase: "connecting" });
        connectingDeadline(op);
      }
    } catch (e) {
      if (valid(op))
        finish(
          e.name === "NotAllowedError"
            ? "กรุณาอนุญาตไมโครโฟนหรือกล้อง"
            : e.message,
          true,
        );
    }
  }
  useEffect(() => {
    if (!ready) return;
    mounted.current = true;
    device.current = crypto.randomUUID();
    let alive = true,
      timer,
      controller,
      failures = 0;
    async function poll() {
      if (!alive) return;
      const tracked = current.current?.id || null,
        trackedPhase = current.current?.phase;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const data = await api(
          device.current,
          "poll",
          { id: tracked },
          controller.signal,
        );
        if (!alive) return;
        failures = 0;
        const c = current.current;
        if (tracked !== (c?.id || null)) return;
        if (!data) {
          if (c && c.phase !== "preparing" && trackedPhase !== "preparing")
            finish("สายถูกยกเลิกหรือรับจากอุปกรณ์อื่น");
        } else if (terminal[data.status]) {
          if (c) finish(terminal[data.status]);
        } else if (!c && data.status === "ringing") {
          setError("");
          update({
            id: data.id,
            kind: data.kind,
            name: data.callerName,
            offer: data.offer,
            phase: "incoming",
            outgoing: false,
          });
        } else if (
          c?.outgoing &&
          data.status === "accepted" &&
          pcRef.current?.signalingState === "have-local-offer" &&
          data.answer
        ) {
          const op = operation.current,
            pc = pcRef.current;
          try {
            change({ phase: "connecting" });
            await pc.setRemoteDescription({ type: "answer", sdp: data.answer });
            if (valid(op)) connectingDeadline(op);
          } catch (e) {
            if (valid(op)) finish("เชื่อมต่อสายไม่สำเร็จ", true);
          }
        }
      } catch (e) {
        if (!alive) return;
        if (
          current.current &&
          ([401, 403].includes(e.status) || ++failures >= 3)
        )
          finish("ขาดการเชื่อมต่อกับระบบโทร", true);
        if (!current.current && e.status === 503)
          setError("ยังไม่ได้ติดตั้งฐานข้อมูลระบบโทร");
      } finally {
        clearTimeout(timeout);
        if (alive) timer = setTimeout(poll, current.current ? 1500 : 4000);
      }
    }
    poll();
    const leave = () => {
      const c = current.current;
      if (c?.id && c.phase !== "incoming") {
        fetch(
          API_BASE +
            "/communication/calls/" +
            (c.phase === "answering" ? "decline" : "end"),
          {
            method: "POST",
            credentials: "include",
            keepalive: true,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ device: device.current, id: c.id }),
          },
        ).catch(() => {});
      }
      cleanup();
      update(null);
    };
    window.addEventListener("pagehide", leave);
    return () => {
      alive = false;
      mounted.current = false;
      clearTimeout(timer);
      controller?.abort();
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [ready, accountId]);
  useEffect(() => {
    if (!call?.connectedAt) return;
    const tick = () =>
      setSeconds(Math.floor((Date.now() - call.connectedAt) / 1000));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [call?.connectedAt]);
  useEffect(() => {
    if (call?.phase !== "incoming") return;
    // Browsers may block ringing before a user interaction; visual incoming dialog still works.
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    let ctx;
    try {
      ctx = new Audio();
      ctx.resume().catch(() => {});
    } catch {
      return;
    }
    function ring() {
      if (ctx.state !== "running") return;
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = 440;
      g.gain.value = 0.055;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.35);
    }
    ring();
    const timer = setInterval(ring, 1600);
    return () => {
      clearInterval(timer);
      ctx.close().catch(() => {});
    };
  }, [call?.phase]);
  const label = call
    ? {
        preparing: "กำลังเตรียมอุปกรณ์…",
        outgoing: "กำลังโทรออก…",
        incoming: "สายเรียกเข้า",
        answering: "กำลังรับสาย…",
        connecting: "กำลังเชื่อมต่อ…",
        connected:
          String(Math.floor(seconds / 60)).padStart(2, "0") +
          ":" +
          String(seconds % 60).padStart(2, "0"),
      }[call.phase]
    : "";
  return (
    <Context.Provider value={{ startCall, busy: !!call, ready }}>
      {children}
      {error &&
        !call &&
        createPortal(
          <div className="scc-toast" role="status">
            <span>{error}</span>
            <button type="button" aria-label="ปิด" onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>,
          document.body,
        )}
      {call &&
        createPortal(
          <div className="scc-backdrop">
            <section
              className="scc-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={call.kind === "video" ? "วิดีโอคอล" : "โทรด้วยเสียง"}
            >
              <div className="scc-heading">
                <span>
                  {call.kind === "video" ? (
                    <Video size={16} />
                  ) : (
                    <Phone size={16} />
                  )}{" "}
                  {call.kind === "video" ? "วิดีโอคอล" : "โทรด้วยเสียง"}
                </span>
                <span>Safety Chat</span>
              </div>
              <div
                className={
                  "scc-stage" + (call.kind === "video" ? " scc-video" : "")
                }
              >
                {call.kind === "video" && remote ? (
                  <StreamElement stream={remote} video className="scc-remote" />
                ) : (
                  <div className="scc-person">
                    <span className="scc-avatar">
                      <UserRound size={40} />
                    </span>
                    <strong>{call.name}</strong>
                    <small>{label}</small>
                  </div>
                )}
                {call.kind === "video" && local && (
                  <StreamElement
                    stream={local}
                    video
                    muted
                    className="scc-local"
                  />
                )}
                {call.kind === "voice" && remote && (
                  <StreamElement stream={remote} />
                )}
                {call.kind === "video" && remote && (
                  <span className="scc-video-status">
                    {call.name} · {label}
                  </span>
                )}
              </div>
              <div className="scc-controls">
                {call.phase === "incoming" ? (
                  <>
                    <button
                      type="button"
                      className="scc-accept"
                      onClick={accept}
                    >
                      <Phone size={22} />
                      รับสาย
                    </button>
                    <button
                      type="button"
                      className="scc-hangup"
                      onClick={() => finish("ปฏิเสธสายแล้ว", true)}
                    >
                      <PhoneOff size={22} />
                      ปฏิเสธ
                    </button>
                  </>
                ) : (
                  <>
                    {local && (
                      <button
                        type="button"
                        aria-pressed={!mic}
                        onClick={() => {
                          mediaRef.current?.getAudioTracks().forEach((t) => {
                            t.enabled = !mic;
                          });
                          setMic(!mic);
                        }}
                      >
                        {mic ? <Mic size={22} /> : <MicOff size={22} />}{" "}
                        {mic ? "ปิดไมค์" : "เปิดไมค์"}
                      </button>
                    )}
                    {local && call.kind === "video" && (
                      <button
                        type="button"
                        aria-pressed={!camera}
                        onClick={() => {
                          mediaRef.current?.getVideoTracks().forEach((t) => {
                            t.enabled = !camera;
                          });
                          setCamera(!camera);
                        }}
                      >
                        {camera ? <Video size={22} /> : <VideoOff size={22} />}{" "}
                        {camera ? "ปิดกล้อง" : "เปิดกล้อง"}
                      </button>
                    )}
                    {remote && (
                      <button
                        type="button"
                        onClick={() =>
                          document
                            .querySelectorAll(".scc-dialog audio,.scc-remote")
                            .forEach((el) => el.play().catch(() => {}))
                        }
                      >
                        <Volume2 size={22} />
                        เปิดเสียง
                      </button>
                    )}
                    <button
                      type="button"
                      className="scc-hangup"
                      onClick={() => finish("สิ้นสุดการโทร", true)}
                    >
                      <PhoneOff size={22} />
                      วางสาย
                    </button>
                  </>
                )}
              </div>
              <small className="scc-footer">
                การโทรระหว่างผู้ใช้ Safety Chat · ไม่บันทึกเสียงหรือวิดีโอ
              </small>
            </section>
          </div>,
          document.body,
        )}
    </Context.Provider>
  );
}
