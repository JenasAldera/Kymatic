import { useCallback, useEffect, useRef, useState } from 'react';

export function useAudioAnalyser(audioElementRef) {
  const contextRef = useRef(null);
  const analyserRef = useRef(null);
  const smoothingRef = useRef(0.8);
  const [analyser, setAnalyser] = useState(null);
  const activeSourceRef = useRef(null);
  const streamRef = useRef(null);
  const objectUrlRef = useRef(null);
  const [source, setSource] = useState('none');
  const [status, setStatus] = useState('Ready when you are');
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(false);
  const [trackName, setTrackName] = useState('');
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const getContext = useCallback(() => {
    if (!contextRef.current) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        throw new Error('Web Audio is not supported by this browser.');
      }

      const context = new AudioContextConstructor();
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = smoothingRef.current;
      analyser.connect(context.destination);
      contextRef.current = context;
      analyserRef.current = analyser;
      setAnalyser(analyser);
    }

    return contextRef.current;
  }, []);

  const disconnectSource = useCallback(() => {
    if (activeSourceRef.current) {
      activeSourceRef.current.disconnect();
      activeSourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startSystemAudio = useCallback(async () => {
    setError('');
    setStatus('Waiting for screen-share permission…');
    let stream;
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('System audio capture is unavailable in this browser. Try a local audio file instead.');
      }

      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      stream.getVideoTracks().forEach((track) => track.stop());
      if (stream.getAudioTracks().length === 0) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
        throw new Error('No system audio received. Choose a tab or screen and enable “Share system audio”.');
      }

      disconnectSource();
      const context = getContext();
      await context.resume();
      if (audioElementRef.current) audioElementRef.current.pause();
      analyserRef.current.disconnect();
      const audioStream = new MediaStream(stream.getAudioTracks());
      const sourceNode = context.createMediaStreamSource(audioStream);
      sourceNode.connect(analyserRef.current);
      streamRef.current = audioStream;
      stream = null;
      activeSourceRef.current = sourceNode;
      audioStream.getAudioTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          if (streamRef.current === audioStream) {
            disconnectSource();
            setSource('none');
            setPlaying(false);
            setStatus('System audio ended');
          }
        }, { once: true });
      });
      setSource('system');
      setTrackName('');
      setPlaying(false);
      setStatus('Listening to system audio');
    } catch (captureError) {
      if (stream) stream.getTracks().forEach((track) => track.stop());
      if (captureError.name === 'NotAllowedError' || captureError.name === 'AbortError') {
        setStatus('Capture canceled');
        setError('Screen sharing was canceled. You can try again or upload an audio file.');
      } else {
        setStatus('Audio capture unavailable');
        setError(captureError.message || 'Could not start system audio capture.');
      }
    }
  }, [audioElementRef, disconnectSource, getContext]);

  const loadFile = useCallback(async (file) => {
    if (!file) return;
    const supportedType = /\.(mp3|wav|ogg)$/i.test(file.name)
      || ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg'].includes(file.type);
    if (!supportedType) {
      setError('Choose an MP3, WAV, or OGG audio file.');
      return;
    }

    setError('');
    try {
      const audio = audioElementRef.current;
      if (!audio) throw new Error('The audio player is not available.');
      const context = getContext();
      await context.resume();
      disconnectSource();
      analyserRef.current.connect(context.destination);
      if (!audio._kymaticSource) {
        audio._kymaticSource = context.createMediaElementSource(audio);
      }

      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = URL.createObjectURL(file);
      audio.src = objectUrlRef.current;
      audio.load();
      audio._kymaticSource.connect(analyserRef.current);
      activeSourceRef.current = audio._kymaticSource;
      setSource('file');
      setTrackName(file.name);
      setCurrentTime(0);
      setDuration(0);
      setPlaying(false);
      setStatus('File ready to play');
      await audio.play();
      setPlaying(true);
      setStatus('Playing local audio');
    } catch (loadError) {
      setStatus('Could not load audio');
      setError(loadError.message || 'Could not play this audio file.');
    }
  }, [audioElementRef, disconnectSource, getContext]);

  const stop = useCallback(() => {
    disconnectSource();
    if (analyserRef.current) analyserRef.current.disconnect();
    const audio = audioElementRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSource('none');
    setPlaying(false);
    setTrackName('');
    setCurrentTime(0);
    setDuration(0);
    setStatus('Audio stopped');
    setError('');
  }, [audioElementRef, disconnectSource]);

  const togglePlayback = useCallback(async () => {
    const audio = audioElementRef.current;
    if (!audio || source !== 'file') return;
    if (audio.paused) {
      try {
        await getContext().resume();
        await audio.play();
        setPlaying(true);
        setStatus('Playing local audio');
        setError('');
      } catch (playError) {
        setError(playError.message || 'Could not start playback.');
      }
    } else {
      audio.pause();
      setPlaying(false);
      setStatus('Local audio paused');
    }
  }, [audioElementRef, getContext, source]);

  const updateSmoothing = useCallback((value) => {
    smoothingRef.current = value;
    if (analyserRef.current) analyserRef.current.smoothingTimeConstant = value;
  }, []);

  const seek = useCallback((time) => {
    if (audioElementRef.current && Number.isFinite(time)) {
      audioElementRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, [audioElementRef]);

  useEffect(() => {
    const audio = audioElementRef.current;
    if (!audio) return undefined;
    const updateTime = () => setCurrentTime(audio.currentTime || 0);
    const updateDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEnded = () => {
      setPlaying(false);
      setStatus('Track finished');
    };
    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', onEnded);
    };
  }, [audioElementRef]);

  useEffect(() => () => {
    disconnectSource();
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    if (contextRef.current && contextRef.current.state !== 'closed') {
      contextRef.current.close();
    }
  }, [disconnectSource]);

  return {
    analyser,
    currentTime,
    duration,
    error,
    playing,
    source,
    status,
    trackName,
    loadFile,
    seek,
    startSystemAudio,
    stop,
    togglePlayback,
    updateSmoothing,
  };
}
