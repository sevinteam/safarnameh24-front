// Forcing next.js to render this component as client side component
'use client';

import {
  AudioWaveHandle,
  AudioWavePropsType,
} from '@/types/dashboard/component';
import { cn } from '@/utils/utils';
import React, {
  ReactNode,
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from 'react';
import WaveSurfer from 'wavesurfer.js';

// Define exposed methods for parent (HOC can call these)
const AudioWave = forwardRef<AudioWaveHandle, AudioWavePropsType>(
  (
    {
      audioUrl,
      className,
      backgroundColor = '#A9C5FB',
      progressColor = '#343434',
    },
    ref,
  ): ReactNode => {
    const waveformRef = useRef<HTMLDivElement | null>(null);
    const wavesurferRef = useRef<WaveSurfer | null>(null);

    useEffect(() => {
      if (!waveformRef.current || !audioUrl || audioUrl === '/randomMusic.mp3') return;

      try {
        wavesurferRef.current = WaveSurfer.create({
          container: waveformRef.current,
          waveColor: backgroundColor,
          progressColor: progressColor,
          cursorColor: 'transparent',
          barWidth: 2,
          barHeight: 1,
          barGap: 2,
        });

        wavesurferRef.current.load(audioUrl).catch(() => {
          // Ignore network / abort fetch failures silently
        });

        wavesurferRef.current.on('error', (err) => {
          // Ignore abort errors from Wavesurfer
          if (String(err).includes('aborted') || String(err).includes('AbortError')) return;
          console.warn('Wavesurfer error:', err);
        });
      } catch (e) {
        console.warn('Wavesurfer init warning:', e);
      }

      return () => {
        try {
          if (wavesurferRef.current) {
            wavesurferRef.current.destroy();
            wavesurferRef.current = null;
          }
        } catch {
          // Suppress destroy abort errors
        }
      };
    }, [audioUrl, backgroundColor, progressColor]);

    // Expose play/pause/toggle to parent
    useImperativeHandle(ref, () => ({
      play: () => wavesurferRef.current?.play(),
      pause: () => wavesurferRef.current?.pause(),
      getDuration: () => wavesurferRef.current?.getDuration() ?? null,
      isPlaying: () => !!wavesurferRef.current?.isPlaying(),
    }));

    return <div ref={waveformRef} className={cn('!z-0', className)} />;
  },
);

AudioWave.displayName = 'AudioWave';
export default AudioWave;
