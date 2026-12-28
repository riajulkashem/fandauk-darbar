'use client';

/**
 * Template bottom player bar + WebAudio zikr synth — port of
 * playerHTML/ensureAudio/buildTrack/playAudio/pauseAudio/setTrack/blip
 * from docs/design/reference-template.html. Tracks come from the
 * gallery-media CMS doc: a track with a recording URL plays as real
 * audio (HTML5 element); the code-side synth presets stay as the
 * no-recording fallback. Gallery rows remote-control the bar through
 * window events ('fds:play-track', 'fds:tas-blip').
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { AUDIO_TRACKS } from '@/lib/template-data';
import type {
  GalleryAudioTrack,
  GallerySynthKey,
} from '@/features/content/types';
import { loc } from '@/lib/template';
import { AppSelect } from '@/components/ui/app-select';
import { TplIcon } from './tpl-icon';
import { fdsToast } from './toast';

type TrackCfg = (typeof AUDIO_TRACKS)[number]['cfg'];

/** Code-side synth presets keyed by the doc's fallback key. */
const SYNTH_CFG: Record<GallerySynthKey, TrackCfg> = {
  muraqaba: AUDIO_TRACKS[0].cfg,
  khwajegan: AUDIO_TRACKS[1].cfg,
  noor: AUDIO_TRACKS[2].cfg,
};

export function Player({
  locale,
  tracks,
}: {
  locale: Locale;
  /** CMS gallery-media tracks (real recordings + synth fallbacks). */
  tracks: GalleryAudioTrack[];
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [elapsed, setElapsed] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const acRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const nodesRef = useRef<Array<AudioNode & { stop?: () => void }>>([]);
  const stateRef = useRef({ index: 0, playing: false, volume: 0.6 });

  const current = tracks[index];

  useEffect(() => {
    stateRef.current = { index, playing, volume };
  }, [index, playing, volume]);

  const broadcast = useCallback((idx: number, isPlaying: boolean) => {
    window.dispatchEvent(
      new CustomEvent('fds:player-state', {
        detail: { index: idx, playing: isPlaying },
      }),
    );
  }, []);

  useEffect(() => {
    document.body.classList.toggle('player-hidden', hidden);
    return () => {
      document.body.classList.remove('player-hidden');
    };
  }, [hidden]);

  const stopSynth = useCallback(() => {
    const ac = acRef.current;
    const master = masterRef.current;
    if (ac && master) {
      master.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      window.setTimeout(() => {
        if (!stateRef.current.playing && acRef.current?.suspend) {
          acRef.current.suspend().catch(() => undefined);
        }
      }, 350);
    }
    nodesRef.current.forEach((n) => {
      try {
        n.stop?.();
      } catch {
        // already stopped
      }
      try {
        n.disconnect();
      } catch {
        // already disconnected
      }
    });
    nodesRef.current = [];
  }, []);

  const ensureAudio = useCallback((): boolean => {
    if (acRef.current) return true;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ac = new AC();
      const master = ac.createGain();
      master.gain.value = 0;
      const delay = ac.createDelay(1.2);
      delay.delayTime.value = 0.42;
      const fb = ac.createGain();
      fb.gain.value = 0.34;
      const wet = ac.createGain();
      wet.gain.value = 0.22;
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(ac.destination);
      master.connect(ac.destination);
      master.connect(delay);
      acRef.current = ac;
      masterRef.current = master;
      return true;
    } catch {
      acRef.current = null;
      return false;
    }
  }, []);

  const buildTrack = useCallback((cfg: TrackCfg) => {
    const ac = acRef.current;
    const master = masterRef.current;
    if (!ac || !master) return;
    nodesRef.current.forEach((n) => {
      try {
        n.stop?.();
      } catch {
        // already stopped
      }
      try {
        n.disconnect();
      } catch {
        // already disconnected
      }
    });
    nodesRef.current = [];
    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = cfg.filter;
    filt.Q.value = 0.7;
    filt.connect(master);
    const vca = ac.createGain();
    vca.gain.value = 1;
    vca.connect(filt);
    const lfo = ac.createOscillator();
    lfo.frequency.value = cfg.lfo;
    const lg = ac.createGain();
    lg.gain.value = cfg.depth * 0.5;
    lfo.connect(lg);
    lg.connect(vca.gain);
    lfo.start();
    nodesRef.current.push(
      lfo as AudioNode & { stop?: () => void },
      lg,
    );
    cfg.parts.forEach((p, i) => {
      const o = ac.createOscillator();
      o.type = cfg.wave as OscillatorType;
      o.frequency.value = cfg.base * p;
      o.detune.value = i % 2 ? 3 : -3;
      const og = ac.createGain();
      og.gain.value = i === 0 ? 0.5 : 0.22 / Math.sqrt(i);
      o.connect(og);
      og.connect(vca);
      o.start();
      nodesRef.current.push(
        o as unknown as AudioNode & { stop?: () => void },
        og,
      );
    });
    const flfo = ac.createOscillator();
    flfo.frequency.value = cfg.lfo * 0.6;
    const fg = ac.createGain();
    fg.gain.value = cfg.filter * 0.25;
    flfo.connect(fg);
    fg.connect(filt.frequency);
    flfo.start();
    nodesRef.current.push(
      flfo as AudioNode & { stop?: () => void },
      fg,
      filt,
      vca,
    );
  }, []);

  const play = useCallback(() => {
    const track = tracks[stateRef.current.index];
    if (!track) return;
    if (track.fileUrl) {
      const el = audioRef.current;
      if (!el) return;
      // The element's src is set here synchronously: play() is called from
      // the track-click handler before the post-render src effect runs, so
      // relying on that effect alone would call play() with the old/empty
      // source on first click.
      if (el.src !== track.fileUrl) {
        el.src = track.fileUrl;
        el.currentTime = 0;
      }
      el.volume = stateRef.current.volume;
      el.play().then(
        () => {
          setPlaying(true);
          broadcast(stateRef.current.index, true);
        },
        () => {
          fdsToast(
            locale === 'bn'
              ? 'রেকর্ডিং চালানো যায়নি'
              : 'Could not play the recording',
            'err',
          );
        },
      );
      return;
    }
    if (!ensureAudio()) {
      fdsToast(
        locale === 'bn' ? 'অডিও সমর্থিত নয়' : 'Audio not supported',
        'warn',
      );
      return;
    }
    const ac = acRef.current!;
    const master = masterRef.current!;
    const resume = ac.resume ? ac.resume() : Promise.resolve();
    Promise.resolve(resume)
      .catch(() => undefined)
      .then(() => {
        if (!nodesRef.current.length)
          buildTrack(SYNTH_CFG[track.synth] ?? SYNTH_CFG.muraqaba);
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setTargetAtTime(
          stateRef.current.volume * 0.5,
          ac.currentTime,
          0.25,
        );
        setPlaying(true);
        broadcast(stateRef.current.index, true);
      });
  }, [broadcast, buildTrack, ensureAudio, locale, tracks]);

  const pause = useCallback(() => {
    const track = tracks[stateRef.current.index];
    if (track?.fileUrl) {
      audioRef.current?.pause();
      setPlaying(false);
      broadcast(stateRef.current.index, false);
      return;
    }
    const ac = acRef.current;
    const master = masterRef.current;
    if (!ac || !master) return;
    master.gain.setTargetAtTime(0, ac.currentTime, 0.12);
    window.setTimeout(() => {
      if (!stateRef.current.playing && acRef.current?.suspend)
        acRef.current.suspend().catch(() => undefined);
    }, 350);
    setPlaying(false);
    broadcast(stateRef.current.index, false);
  }, [broadcast, tracks]);

  const setTrack = useCallback(
    (i: number, autoplay = false) => {
      if (!tracks.length) return;
      const next = (i + tracks.length) % tracks.length;
      // Switching engines: stop whatever is currently sounding.
      audioRef.current?.pause();
      stopSynth();
      setIndex(next);
      setElapsed(0);
      if (autoplay && !stateRef.current.playing) {
        // play() reads stateRef — update it synchronously first.
        stateRef.current = { ...stateRef.current, index: next };
        play();
      } else {
        broadcast(next, stateRef.current.playing);
      }
    },
    [broadcast, play, stopSynth, tracks],
  );

  const blip = useCallback((freq: number, dur: number, vol: number) => {
    const ac = acRef.current;
    if (!ac || ac.state !== 'running') return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = freq;
    o.type = 'sine';
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(vol * 0.01, ac.currentTime + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur + 0.02);
  }, []);

  useEffect(() => {
    const onPlayTrack = (e: Event) => {
      const detail = (e as CustomEvent<{ index: number }>).detail;
      setTrack(detail.index, true);
    };
    const onBlip = (e: Event) => {
      const detail = (
        e as CustomEvent<{ freq: number; dur: number; vol: number }>
      ).detail;
      blip(detail.freq, detail.dur, detail.vol);
    };
    const onPause = () => pause();
    window.addEventListener('fds:play-track', onPlayTrack);
    window.addEventListener('fds:tas-blip', onBlip);
    window.addEventListener('fds:pause-player', onPause);
    return () => {
      window.removeEventListener('fds:play-track', onPlayTrack);
      window.removeEventListener('fds:tas-blip', onBlip);
      window.removeEventListener('fds:pause-player', onPause);
    };
  }, [blip, pause, setTrack]);

  // Recording clock follows the audio element; synth keeps the timer.
  useEffect(() => {
    if (!playing) return;
    if (current?.fileUrl) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [current?.fileUrl, playing]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTime = () => setElapsed(Math.floor(el.currentTime));
    const onEnded = () => {
      setPlaying(false);
      broadcast(stateRef.current.index, false);
    };
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('ended', onEnded);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('ended', onEnded);
    };
  }, [broadcast]);

  // Keep the element's source in sync with the selected track.
  useEffect(() => {
    const el = audioRef.current;
    if (el && current?.fileUrl) el.src = current.fileUrl;
  }, [current?.fileUrl]);

  if (!tracks.length) return null;

  const tr = tracks[index] ?? tracks[0];
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <>
      <audio ref={audioRef} preload="none" />
      <div
        className={`player-bar${hidden ? ' hidden-bar' : ''}${playing ? ' playing' : ''}`}
        id="player-bar"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-2.5 sm:px-6">
          <button
            className="icon-btn"
            onClick={() => setHidden(true)}
            aria-label="hide player"
          >
            <TplIcon name="chevD" size={16} />
          </button>
          <div className="eq flex-none" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold">
              {loc(tr.title, locale)}
            </div>
            <div className="muted flex items-center gap-2 text-[10.5px]">
              <span className="gold-text font-bold">
                {tr.fileUrl
                  ? loc({ bn: 'বয়ান', en: 'Bayan' }, locale)
                  : locale === 'bn'
                    ? 'জিকির'
                    : 'Zikr'}
              </span>
              <span>•</span>
              <span>
                {tr.fileUrl
                  ? loc({ bn: 'রেকর্ডিং', en: 'Recording' }, locale)
                  : // No uploaded recording: this is the on-device synth
                    // preset, not a live stream — label it honestly.
                    loc({ bn: 'সিন্থ অ্যাম্বিয়েন্স', en: 'Synth ambience' }, locale)}
              </span>
              <span className="hidden sm:inline">•</span>
              <span
                id="player-elapsed"
                className="hidden tabular-nums sm:inline"
              >
                {locale === 'bn'
                  ? mm.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) +
                    ':' +
                    ss.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
                  : `${mm}:${ss}`}
              </span>
            </div>
          </div>
          <div className="flex flex-none items-center gap-1.5">
            <button
              className="icon-btn"
              onClick={() => setTrack(index - 1)}
              aria-label="previous"
            >
              <TplIcon name="prev" size={15} />
            </button>
            <button
              className="btn-gold !p-0 !rounded-full w-11 h-11"
              onClick={() => (playing ? pause() : play())}
              aria-label="play/pause"
              id="player-play"
            >
              <TplIcon name={playing ? 'pause' : 'play'} size={18} />
            </button>
            <button
              className="icon-btn"
              onClick={() => setTrack(index + 1)}
              aria-label="next"
            >
              <TplIcon name="next" size={15} />
            </button>
          </div>
          <AppSelect
            className="hidden flex-none !w-auto md:block"
            size="sm"
            value={String(index)}
            onChange={(v) => setTrack(Number(v))}
            ariaLabel="track"
            isSearchable={false}
            options={tracks.map((t, i) => ({
              value: String(i),
              label: loc(t.title, locale),
            }))}
          />
          <div className="hidden w-28 flex-none items-center gap-2 sm:flex">
            <TplIcon name="wave" size={15} className="muted" />
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(volume * 100)}
              className="w-full"
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                setVolume(v);
                stateRef.current = { ...stateRef.current, volume: v };
                if (audioRef.current) audioRef.current.volume = v;
                const ac = acRef.current;
                const master = masterRef.current;
                if (ac && master && stateRef.current.playing) {
                  master.gain.setTargetAtTime(
                    v * 0.5,
                    ac.currentTime,
                    0.1,
                  );
                }
              }}
              aria-label="volume"
            />
          </div>
        </div>
      </div>
      {hidden ? (
        <button
          className={`float-music${playing ? ' playing' : ''}`}
          onClick={() => setHidden(false)}
          aria-label="show player"
        >
          <TplIcon name="music" size={22} />
        </button>
      ) : null}
    </>
  );
}
