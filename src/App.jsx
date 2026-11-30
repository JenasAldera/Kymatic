import { useRef, useState } from 'react';
import ControlHUD from './components/ControlHUD.jsx';
import VisualizerCanvas from './components/VisualizerCanvas.jsx';
import { useAudioAnalyser } from './hooks/useAudioAnalyser.js';

export default function App() {
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState('oscilloscope');
  const [theme, setTheme] = useState('cyan');
  const [gain, setGain] = useState(1.2);
  const [smoothing, setSmoothing] = useState(0.8);
  const [dragging, setDragging] = useState(false);
  const audio = useAudioAnalyser(audioRef);

  const uploadFile = () => fileInputRef.current?.click();
  const handleFile = (file) => {
    if (file) audio.loadFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <main
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        handleFile(event.dataTransfer.files[0]);
      }}
    >
      <VisualizerCanvas
        analyser={audio.analyser}
        source={audio.source}
        mode={mode}
        theme={theme}
        gain={gain}
        active={audio.source !== 'none'}
      />
      <div className="ambient-orb ambient-orb-one" />
      <div className="ambient-orb ambient-orb-two" />
      <ControlHUD
        mode={mode}
        setMode={setMode}
        theme={theme}
        setTheme={setTheme}
        gain={gain}
        setGain={setGain}
        smoothing={smoothing}
        setSmoothing={(value) => {
          setSmoothing(value);
          audio.updateSmoothing(value);
        }}
        status={audio.status}
        source={audio.source}
        trackName={audio.trackName}
        playing={audio.playing}
        currentTime={audio.currentTime}
        duration={audio.duration}
        error={audio.error}
        onSystemAudio={audio.startSystemAudio}
        onUpload={uploadFile}
        onStop={audio.stop}
        onTogglePlayback={audio.togglePlayback}
        onSeek={audio.seek}
        dragging={dragging}
      />
      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
        onChange={(event) => handleFile(event.target.files?.[0])}
        tabIndex="-1"
      />
      <audio ref={audioRef} className="visually-hidden" />
    </main>
  );
}
