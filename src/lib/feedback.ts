import { createContext, useContext, useEffect, useRef, useState } from "react";

type Channel = "sound" | "vibration";
type Preferences = Record<Channel, boolean>;
const silent: Preferences = { sound: false, vibration: false };
const storageKey = "tarikh.feedback";

function readSettings(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    return { sound: saved?.sound === true, vibration: saved?.vibration === true };
  } catch {
    return silent;
  }
}

function tone(audio: AudioContext, frequency: number, delay: number, duration: number) {
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.8, start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.055, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

export function useFeedbackController() {
  const [settings, setSettings] = useState(silent);
  const [supported, setSupported] = useState(silent);
  const audio = useRef<AudioContext | null>(null);
  const current = useRef(silent);

  function apply(next: Preferences) {
    current.current = next;
    setSettings(next);
    if (!next.sound && audio.current) {
      void audio.current.close().catch(() => {});
      audio.current = null;
    }
  }

  function play(channels: Preferences, success = false) {
    if (document.hidden) return;
    if (channels.sound && typeof AudioContext === "function") {
      try {
        const context = (audio.current ??= new AudioContext());
        if (context.state === "suspended") void context.resume().catch(() => {});
        tone(context, success ? 590 : 420, 0, success ? 0.09 : 0.05);
        if (success) tone(context, 790, 0.075, 0.12);
      } catch {
        // Audio may be restricted even when the API is present.
      }
    }
    if (channels.vibration && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(success ? [14, 45, 14] : 10);
      } catch {
        // The device can block vibration independently of sound.
      }
    }
  }

  useEffect(() => {
    setSupported({
      sound: typeof AudioContext === "function",
      vibration: typeof navigator.vibrate === "function",
    });
    apply(readSettings());
    function onStorage(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) apply(readSettings());
    }
    // Capture before navigation can remove the clicked link or button.
    function onClick(event: MouseEvent) {
      if (!event.isTrusted || !(event.target instanceof Element)) return;
      const control = event.target.closest(
        "button, a[href], summary, [role=button], input[type=submit]",
      );
      if (!control || control.closest(":disabled, [aria-disabled=true], [data-feedback-skip]"))
        return;
      play(current.current);
    }
    document.addEventListener("click", onClick, true);
    window.addEventListener("storage", onStorage);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("storage", onStorage);
      current.current = silent;
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);

  function change(channel: Channel, enabled: boolean) {
    const next = { ...current.current, [channel]: enabled };
    apply(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep the choices in memory when browser storage is blocked.
    }
    if (enabled) play({ ...silent, [channel]: true });
  }

  return { settings, supported, change, success: () => play(current.current, true) };
}

export const FeedbackContext = createContext<ReturnType<typeof useFeedbackController> | null>(null);

export function useFeedback() {
  const feedback = useContext(FeedbackContext);
  if (!feedback) throw new Error("Feedback controls require the site root.");
  return feedback;
}
