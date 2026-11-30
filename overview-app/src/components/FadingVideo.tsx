import React, { useEffect, useRef, useState } from 'react';

interface FadingVideoProps {
  src: string | string[];
  className?: string;
  style?: React.CSSProperties;
}

export const FadingVideo: React.FC<FadingVideoProps> = ({ src, className = '', style }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const sources = Array.isArray(src) ? src : [src];
  const currentSrc = sources[currentIndex % sources.length];
  const fadeAnimationRef = useRef<number | null>(null);
  const isFadingOutRef = useRef(false);

  const setOpacity = (val: number) => {
    if (videoRef.current) {
      videoRef.current.style.opacity = String(Math.max(0, Math.min(1, val)));
    }
  };

  const fadeIn = (duration = 500) => {
    if (fadeAnimationRef.current) cancelAnimationFrame(fadeAnimationRef.current);
    const startTime = performance.now();
    const initialOpacity = videoRef.current ? parseFloat(videoRef.current.style.opacity || '0') : 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const current = initialOpacity + (1 - initialOpacity) * progress;
      setOpacity(current);
      if (progress < 1) {
        fadeAnimationRef.current = requestAnimationFrame(step);
      }
    };
    fadeAnimationRef.current = requestAnimationFrame(step);
  };

  const fadeOut = (duration = 550) => {
    if (fadeAnimationRef.current) cancelAnimationFrame(fadeAnimationRef.current);
    const startTime = performance.now();
    const initialOpacity = videoRef.current ? parseFloat(videoRef.current.style.opacity || '1') : 1;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const current = initialOpacity * (1 - progress);
      setOpacity(current);
      if (progress < 1) {
        fadeAnimationRef.current = requestAnimationFrame(step);
      }
    };
    fadeAnimationRef.current = requestAnimationFrame(step);
  };

  const handleLoadedData = () => {
    isFadingOutRef.current = false;
    fadeIn(500);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    const remaining = video.duration - video.currentTime;
    if (remaining <= 0.55 && !isFadingOutRef.current) {
      isFadingOutRef.current = true;
      fadeOut(550);
    }
  };

  const handleEnded = () => {
    isFadingOutRef.current = false;
    if (sources.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % sources.length);
    } else if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().then(() => fadeIn(500)).catch(() => {});
    }
  };

  useEffect(() => {
    setOpacity(0);
    isFadingOutRef.current = false;
  }, [currentSrc]);

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{
        background: 'radial-gradient(ellipse at top, #0f1a0a 0%, #000 70%)',
      }}
    >
      <video
        ref={videoRef}
        src={currentSrc}
        className={className}
        style={{ ...style, opacity: 0 }}
        autoPlay
        muted
        playsInline
        preload="auto"
        onLoadedData={handleLoadedData}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />
    </div>
  );
};
