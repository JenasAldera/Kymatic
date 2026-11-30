import { useEffect, useRef } from 'react';

const palette = {
  cyan: { main: '#6af4e5', secondary: '#58a8ff', glow: '106, 244, 229' },
  amber: { main: '#ffc66d', secondary: '#ff795f', glow: '255, 198, 109' },
  green: { main: '#9bff8a', secondary: '#37dca5', glow: '155, 255, 138' },
  violet: { main: '#c4a0ff', secondary: '#6f8dff', glow: '196, 160, 255' },
};

function drawGrid(context, width, height, color) {
  context.save();
  context.strokeStyle = `rgba(${color.glow}, 0.055)`;
  context.lineWidth = 1;
  const step = 56;
  for (let x = (width % step); x < width; x += step) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = (height % step); y < height; y += step) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
  context.restore();
}

export default function VisualizerCanvas({ analyser, source, mode, theme, gain, active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    let frameId = 0;
    let width = 0;
    let height = 0;
    let frequency = new Uint8Array(analyser?.frequencyBinCount || 1024);
    let waveform = new Uint8Array(analyser?.fftSize || 2048);
    let peaks = new Float32Array(64);
    let lastFrame = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.fillStyle = '#07090d';
      context.fillRect(0, 0, width, height);
    };

    const draw = (timestamp) => {
      frameId = window.requestAnimationFrame(draw);
      const elapsed = timestamp - lastFrame;
      if (elapsed < 1000 / 144) return;
      lastFrame = timestamp;

      const settings = { mode, theme, gain, active };
      const color = palette[settings.theme] || palette.cyan;
      if (analyser) {
        analyser.getByteFrequencyData(frequency);
        analyser.getByteTimeDomainData(waveform);
      } else {
        frequency.fill(0);
        waveform.fill(128);
      }

      context.fillStyle = 'rgba(7, 9, 13, 0.22)';
      context.fillRect(0, 0, width, height);
      drawGrid(context, width, height, color);

      let sum = 0;
      for (let i = 0; i < frequency.length; i += 1) sum += frequency[i];
      const amplitude = analyser ? sum / frequency.length / 255 : 0;
      const sensitivity = settings.gain;
      context.lineCap = 'round';
      context.lineJoin = 'round';

      if (settings.mode === 'oscilloscope') {
        const centerY = height * 0.51;
        const glow = Math.min(42, 8 + amplitude * sensitivity * 90);
        context.save();
        context.shadowBlur = glow;
        context.shadowColor = color.main;
        context.strokeStyle = color.main;
        context.lineWidth = 2;
        context.beginPath();
        for (let i = 0; i < waveform.length; i += 1) {
          const x = (i / (waveform.length - 1)) * width;
          const y = centerY + ((waveform[i] - 128) / 128) * height * 0.27 * sensitivity;
          if (i === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
        context.globalAlpha = 0.3;
        context.lineWidth = 6;
        context.stroke();
        context.restore();
      } else if (settings.mode === 'radial') {
        const count = 128;
        const centerX = width / 2;
        const centerY = height / 2;
        let bass = 0;
        for (let i = 0; i < 10; i += 1) bass += frequency[i] || 0;
        bass /= 10 * 255;
        const baseRadius = Math.min(width, height) * 0.16 + bass * sensitivity * 32;
        const maxLength = Math.min(width, height) * 0.19;
        context.save();
        context.shadowBlur = 12;
        context.shadowColor = color.main;
        for (let i = 0; i < count; i += 1) {
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          const bin = Math.floor((i / count) * Math.min(frequency.length, 700));
          const value = (frequency[bin] / 255) * sensitivity;
          const barLength = Math.max(2, value * maxLength);
          const inner = baseRadius;
          const outer = inner + barLength;
          context.strokeStyle = i % 4 === 0 ? color.main : color.secondary;
          context.globalAlpha = 0.45 + Math.min(0.55, value * 0.35);
          context.lineWidth = i % 4 === 0 ? 2 : 1.4;
          context.beginPath();
          context.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
          context.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
          context.stroke();
        }
        context.globalAlpha = 0.1;
        context.fillStyle = color.main;
        context.beginPath();
        context.arc(centerX, centerY, baseRadius - 2, 0, Math.PI * 2);
        context.fill();
        context.restore();
      } else {
        const count = 64;
        const gap = 3;
        const barWidth = width / count;
        const floorY = height * 0.78;
        context.save();
        context.shadowBlur = 14;
        context.shadowColor = color.main;
        for (let i = 0; i < count; i += 1) {
          const fraction = (i + 1) / count;
          const bin = Math.min(frequency.length - 1, Math.floor(fraction * fraction * frequency.length * 0.72));
          const value = Math.min(1, (frequency[bin] / 255) * sensitivity);
          const barHeight = Math.max(2, value * height * 0.54);
          peaks[i] = Math.max(value, peaks[i] - 0.0035);
          const x = i * barWidth + gap / 2;
          const w = Math.max(1, barWidth - gap);
          const gradient = context.createLinearGradient(0, floorY - barHeight, 0, floorY);
          gradient.addColorStop(0, color.main);
          gradient.addColorStop(1, color.secondary);
          context.fillStyle = gradient;
          context.globalAlpha = 0.78;
          context.fillRect(x, floorY - barHeight, w, barHeight);
          context.globalAlpha = 0.95;
          context.fillRect(x, floorY - peaks[i] * height * 0.54 - 2, w, 2);
        }
        context.restore();
      }

      if (!settings.active) {
        context.save();
        context.fillStyle = `rgba(${color.glow}, 0.8)`;
        context.font = '500 11px "IBM Plex Mono", monospace';
        context.textAlign = 'center';
        context.fillText('WAITING FOR AUDIO INPUT', width / 2, height * 0.52 + 58);
        context.restore();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    frameId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [active, analyser, gain, mode, source, theme]);

  return <canvas ref={canvasRef} className="visualizer-canvas" aria-label="Real-time audio visualization" />;
}
