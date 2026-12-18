import { useEffect, useRef, useState } from "react";

function trackStore(key: string, write?: File | null) {
  return new Promise<File | undefined>((resolve, reject) => {
    const conn = indexedDB.open("island-sound", 1);
    conn.onupgradeneeded = () => conn.result.createObjectStore("tracks");
    conn.onerror = () => reject(conn.error);
    conn.onsuccess = () => {
      const db = conn.result;
      const tx = db.transaction("tracks", write === undefined ? "readonly" : "readwrite");
      const store = tx.objectStore("tracks");
      const req =
        write === undefined ? store.get(key) : write ? store.put(write, key) : store.delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve(write === undefined ? req.result : undefined);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export default function Music({ storageKey }: { storageKey: string }) {
  const audio = useRef<HTMLAudioElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [song, setSong] = useState<File>();
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const key = storageKey + "-sound";
  const [source, setSource] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === "apple" ? saved : "";
    } catch {
      return "";
    }
  });
  const [compact, setCompact] = useState(false);
  function online(provider: "apple" | "") {
    audio.current?.pause();
    setCompact(false);
    setOpen(false);
    setError("");
    setSource(provider);
    try {
      localStorage.setItem(key, provider || "off");
    } catch {
      /* Keep session controls available. */
    }
  }
  useEffect(() => {
    let live = true;
    trackStore(key)
      .then((f) => {
        if (live) setSong(f);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);
  const play = () =>
    audio.current?.play().catch(() => setError("请点播放，或换一个浏览器支持的音频。"));
  useEffect(() => {
    const player = audio.current!;
    if (!song) return;
    player.volume = 0.34;
    const url = URL.createObjectURL(song);
    player.src = url;
    try {
      if (localStorage.getItem(key) === "on") play();
    } catch {
      play();
    }
    return () => {
      player.pause();
      player.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [song]);
  async function choose(file: File | null) {
    setError("");
    try {
      await trackStore(key, file);
      localStorage.setItem(key, file ? "on" : "off");
    } catch {
      setError("未能保存到本机，设置只在当前页面有效。");
    }
    setSong(file || undefined);
    if (input.current) input.current.value = "";
  }
  return (
    <div className="sound">
      <audio
        ref={audio}
        loop
        onPlay={() => {
          setPlaying(true);
          setError("");
        }}
        onPause={() => setPlaying(false)}
      />
      <button
        className="glass round"
        aria-label={playing || source ? "关闭音乐" : "背景音乐"}
        title={playing || source ? "关闭音乐" : "背景音乐 · Bundle of Joy"}
        aria-expanded={open || !!source}
        onClick={() => {
          if (playing || source) online("");
          else setOpen(!open);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.7"
        >
          <path d="M8 17V6l12-3v12M8 10l12-3" />
          <ellipse cx="5" cy="17.5" rx="3" ry="2.5" />
          <ellipse cx="17" cy="15" rx="3" ry="2.5" />
          {!playing && !source && <path d="M2 2l20 20" />}
        </svg>
      </button>
      {source && (
        <section className={"sound-pop streaming" + (compact ? " compact" : "")}>
          <div>
            <b>Bundle of Joy</b>
            <button onClick={() => setCompact(!compact)}>{compact ? "展开" : "收起"}</button>
            <button aria-label="停止在线播放" onClick={() => online("")}>
              关闭
            </button>
          </div>
          <iframe
            key={source}
            title="Bundle of Joy · Michael Giacchino"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            width="100%"
            height={175}
            src="https://embed.music.apple.com/us/song/bundle-of-joy/1443178621?theme=dark"
          />
          <button
            onClick={() => {
              online("");
              setOpen(true);
            }}
          >
            本地音频
          </button>
        </section>
      )}
      {open && (
        <div className="sound-pop">
          <b>Bundle of Joy</b>
          <p>Michael Giacchino · Inside Out</p>
          <button onClick={() => online("apple")}>Apple Music 试听</button>
          <p>在线音乐需点播放，试听时长由 Apple Music 决定。</p>
          <p>{song?.name || "也可以选择有权使用的本地音频，在本机循环播放。"}</p>
          {song && (
            <button
              onClick={() => {
                if (playing) {
                  audio.current?.pause();
                  localStorage.setItem(key, "off");
                } else {
                  localStorage.setItem(key, "on");
                  play();
                }
              }}
            >
              {playing ? "暂停" : "播放"}
            </button>
          )}
          <input
            type="file"
            hidden
            ref={input}
            accept="audio/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void choose(f);
            }}
          />
          <button onClick={() => input.current?.click()}>{song ? "更换" : "选择音乐"}</button>
          {song && <button onClick={() => choose(null)}>移除</button>}
          <button onClick={() => setOpen(false)}>收起</button>
          {error && <p>{error}</p>}
        </div>
      )}
    </div>
  );
}
