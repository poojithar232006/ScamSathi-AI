import { useEffect, useRef } from 'react';

interface AudioWaveformProps {
  analyser: AnalyserNode | null;
  active: boolean;
  variant?: 'light' | 'dark';
}

export function AudioWaveform({
  analyser,
  active,
  variant = 'light',
}: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    const barCount = 32;
    const dataArray = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      if (analyser && dataArray && active) {
        analyser.getByteFrequencyData(dataArray);
      }

      for (let i = 0; i < barCount; i++) {
        let level = 0.08;
        if (analyser && dataArray && active) {
          const binIdx = Math.min(
            dataArray.length - 1,
            Math.floor((i / barCount) * (dataArray.length * 0.65))
          );
          level = Math.max(0.1, dataArray[binIdx] / 255);
        }

        const barHeight = Math.max(4, level * (height - 4));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        ctx.fillStyle = active
          ? variant === 'dark'
            ? '#2dd4bf'
            : '#0d9488'
          : variant === 'dark'
            ? '#334155'
            : '#cbd5e1';

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      if (active) {
        animationId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [analyser, active, variant]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={36}
      aria-hidden="true"
      className="w-full max-w-[240px] h-9 block"
    />
  );
}
