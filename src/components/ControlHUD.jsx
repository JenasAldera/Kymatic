import { useEffect, useState } from 'react';
import {
  AudioLines,
  CircleStop,
  Disc3,
  FileAudio,
  Pause,
  Play,
  Radio,
  Upload,
} from 'lucide-react';

const modes = [
  { id: 'oscilloscope', label: 'Waveform', Icon: AudioLines },
  { id: 'radial', label: 'Radial', Icon: Disc3 },
  { id: 'bars', label: 'Spectrum', Icon: Radio },
];

const themes = [
  { id: 'cyan', label: 'Cyber Cyan', color: '#6af4e5' },
  { id: 'amber', label: 'Amber Studio', color: '#ffc66d' },
  { id: 'green', label: 'Phosphor Green', color: '#9bff8a' },
  { id: 'violet', label: 'Synth Violet', color: '#c4a0ff' },
];

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export default function ControlHUD({
  mode,
  setMode,
  theme,
  setTheme,
  gain,
  setGain,
  smoothing,
  setSmoothing,
  status,
  source,
  trackName,
  playing,
  currentTime,
  duration,
  error,
  onSystemAudio,
  onUpload,
  onStop,
  onTogglePlayback,
  onSeek,
  dragging,
}) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let timeout;
    const reveal = () => {
      setVisible(true);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => setVisible(false), 3000);
    };
    window.addEventListener('mousemove', reveal);
    window.addEventListener('keydown', reveal);
    reveal();
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('mousemove', reveal);
      window.removeEventListener('keydown', reveal);
    };
  }, []);

  return (
    <div className={`app-shell ${dragging ? 'is-dragging' : ''}`}>
      <header className="brand-lockup">
        <div className="brand-mark"><span /></div>
        <div>
          <div className="brand-name">KYMATIC<span className="brand-period">.</span></div>
          <div className="brand-subtitle">AUDIO VISUALIZER <span>—</span> 01</div>
        </div>
      </header>

      <div className="top-status">
        <span className={`status-led ${source !== 'none' ? 'is-live' : ''}`} />
        <span>{source === 'system' ? 'SYSTEM INPUT' : source === 'file' ? 'LOCAL INPUT' : 'STANDBY'}</span>
      </div>

      {error && <div className="inline-error" role="status">{error}</div>}
      {dragging && (
        <div className="drop-overlay">
          <div className="drop-card"><Upload size={24} /><span>Drop audio to visualize</span></div>
        </div>
      )}

      <section className={`control-dock ${visible ? 'is-visible' : ''}`} aria-label="Visualizer controls">
        <div className="dock-topline">
          <div className="now-playing">
            <div className={`track-icon ${source === 'system' ? 'is-live' : ''}`}>
              {source === 'system' ? <Radio size={16} /> : <FileAudio size={16} />}
            </div>
            <div className="track-meta">
              <span className="track-title">{trackName || (source === 'system' ? 'System audio' : 'No audio selected')}</span>
              <span className="track-status">{status}</span>
            </div>
          </div>

          <div className="dock-actions">
            <button type="button" className={`source-button ${source === 'system' ? 'selected' : ''}`} onClick={onSystemAudio}>
              <Radio size={15} /><span>Capture system audio</span>
            </button>
            <button type="button" className="icon-button upload-button" onClick={onUpload} aria-label="Upload audio file" title="Upload audio file">
              <Upload size={16} />
            </button>
            <button type="button" className="icon-button stop-button" onClick={onStop} aria-label="Stop audio" title="Stop audio">
              <CircleStop size={16} />
            </button>
          </div>
        </div>

        <div className="dock-divider" />

        <div className="dock-controls">
          <div className="playback-group">
            <button
              type="button"
              className="play-button"
              onClick={onTogglePlayback}
              disabled={source !== 'file'}
              aria-label={playing ? 'Pause audio' : 'Play audio'}
            >
              {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
            </button>
            <span className="timecode">{formatTime(currentTime)}</span>
            <input
              className="seek-slider"
              type="range"
              min="0"
              max={duration || 1}
              step="0.1"
              value={Math.min(currentTime, duration || 1)}
              onChange={(event) => onSeek(Number(event.target.value))}
              aria-label="Seek audio"
              style={{ '--range-progress': `${duration ? (currentTime / duration) * 100 : 0}%` }}
            />
            <span className="timecode">{formatTime(duration)}</span>
          </div>

          <div className="mode-selector" aria-label="Visualization mode">
            {modes.map(({ id, label, Icon }) => (
              <button
                type="button"
                key={id}
                className={`mode-button ${mode === id ? 'active' : ''}`}
                onClick={() => setMode(id)}
                aria-pressed={mode === id}
                title={label}
              >
                <Icon size={15} /><span>{label}</span>
              </button>
            ))}
          </div>

          <div className="settings-group">
            <label className="range-control">
              <span>GAIN</span>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={gain}
                onChange={(event) => setGain(Number(event.target.value))}
                style={{ '--range-progress': `${((gain - 0.5) / 2) * 100}%` }}
                aria-label={`Gain ${gain.toFixed(1)}x`}
              />
              <b>{gain.toFixed(1)}x</b>
            </label>
            <label className="range-control">
              <span>SMOOTH</span>
              <input
                type="range"
                min="0.1"
                max="0.95"
                step="0.05"
                value={smoothing}
                onChange={(event) => setSmoothing(Number(event.target.value))}
                style={{ '--range-progress': `${((smoothing - 0.1) / 0.85) * 100}%` }}
                aria-label={`Smoothing ${smoothing.toFixed(2)}`}
              />
              <b>{smoothing.toFixed(2)}</b>
            </label>
          </div>

          <div className="theme-selector" aria-label="Color theme">
            {themes.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`theme-swatch ${theme === item.id ? 'active' : ''}`}
                onClick={() => setTheme(item.id)}
                aria-label={item.label}
                aria-pressed={theme === item.id}
                title={item.label}
                style={{ '--swatch-color': item.color }}
              />
            ))}
          </div>
        </div>
      </section>
      <div className={`dock-hint ${visible ? 'is-hidden' : ''}`}>MOVE TO REVEAL CONTROLS</div>
    </div>
  );
}
