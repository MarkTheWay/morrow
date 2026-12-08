import { useEffect, useRef, useState } from "react";

interface AudioState {
  context: AudioContext;
  master: GainNode;
  oscillators: OscillatorNode[];
}

export function SoundToggle() {
  const [on, setOn] = useState(false);
  const audio = useRef<AudioState | null>(null);

  useEffect(() => {
    return () => {
      const state = audio.current;
      if (!state) return;
      try {
        state.master.gain.cancelScheduledValues(state.context.currentTime);
        state.master.gain.setTargetAtTime(0, state.context.currentTime, 0.08);
        for (const oscillator of state.oscillators) oscillator.stop(state.context.currentTime + 0.4);
        void state.context.close();
      } catch {
        // A browser that has already closed the context needs no further cleanup.
      }
      audio.current = null;
    };
  }, []);

  async function toggle() {
    if (on) {
      const state = audio.current;
      if (state) {
        try {
          state.master.gain.cancelScheduledValues(state.context.currentTime);
          state.master.gain.setTargetAtTime(0, state.context.currentTime, 0.12);
          for (const oscillator of state.oscillators) oscillator.stop(state.context.currentTime + 0.6);
          window.setTimeout(() => void state.context.close(), 900);
        } catch {
          // The toggle still turns off if the audio graph has already stopped.
        }
        audio.current = null;
      }
      setOn(false);
      return;
    }

    try {
      const context = new AudioContext();
      const master = context.createGain();
      master.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.6;

      const first = context.createOscillator();
      first.type = "sine";
      first.frequency.value = 110;
      const second = context.createOscillator();
      second.type = "sine";
      second.frequency.value = 164.81;
      second.detune.value = 7;
      const third = context.createOscillator();
      third.type = "triangle";
      third.frequency.value = 220;
      third.detune.value = -4;

      const thirdGain = context.createGain();
      thirdGain.gain.value = 0.18;

      first.connect(filter);
      second.connect(filter);
      third.connect(thirdGain);
      thirdGain.connect(filter);
      filter.connect(master);
      master.connect(context.destination);

      for (const oscillator of [first, second, third]) oscillator.start();
      master.gain.setTargetAtTime(0.035, context.currentTime, 1.4);
      audio.current = { context, master, oscillators: [first, second, third] };
      setOn(true);
    } catch {
      setOn(false);
    }
  }

  return (
    <button className="sound-toggle" type="button" onClick={toggle} aria-pressed={on}>
      <span className="sound-toggle__bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Sound {on ? "on" : "off"}
    </button>
  );
}
