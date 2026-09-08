import React, { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import gsap from 'gsap';

export default function Loader({ onComplete, onRevealStart }) {
  const { active, progress, loaded, total } = useProgress();
  const containerRef = useRef(null);
  const brandRef = useRef(null);
  const progressRef = useRef(null);
  const [statusText, setStatusText] = useState('Calibrating natural studio illumination...');

  // Smooth local progress value to prevent rapid jumps
  const [smoothProgress, setSmoothProgress] = useState(0);

  useEffect(() => {
    // Animate progress smoothly using a lexically-scoped target object to prevent minifier 'this' context bindings crashes
    const targetObj = { val: smoothProgress };
    gsap.to(targetObj, {
      val: progress,
      duration: 0.4,
      ease: 'power2.inOut',
      onUpdate: () => {
        setSmoothProgress(Math.min(Math.round(targetObj.val), 100));
      }
    });
  }, [progress]);

  // Handle dynamic luxury status messages
  useEffect(() => {
    if (smoothProgress <= 30) {
      setStatusText('Calibrating natural studio illumination...');
    } else if (smoothProgress <= 60) {
      setStatusText('Polishing vitrified tile glazes...');
    } else if (smoothProgress <= 85) {
      setStatusText('Laying architectural structures...');
    } else if (smoothProgress < 100) {
      setStatusText('Aligning gold fixture specs...');
    } else {
      setStatusText('Showroom ready.');
    }
  }, [smoothProgress]);

  // Handle theatrical entrance reveal when loaded
  useEffect(() => {
    // If progress hits 100
    if (smoothProgress === 100) {
      const tl = gsap.timeline();

      // 1. Crisp, refined fade-out of typographic branding & progress indicator
      tl.to([brandRef.current, progressRef.current], {
        opacity: 0,
        y: -12,
        duration: 0.45,
        ease: 'power2.out',
        stagger: 0.06
      });

      // 2. Smooth cinematic dissolve of the loader container
      tl.to(containerRef.current, {
        opacity: 0,
        duration: 0.85,
        ease: 'power2.inOut',
        onStart: () => {
          if (onRevealStart) onRevealStart();
        },
        onComplete: () => {
          if (onComplete) onComplete();
        }
      }, '-=0.1');

      // 3. Hide completely from viewport interaction
      tl.set(containerRef.current, { visibility: 'hidden', pointerEvents: 'none' });
    }
  }, [smoothProgress, onComplete, onRevealStart]);

  return (
    <div ref={containerRef} className="loader-container">
      {/* Editorial Branding */}
      <div ref={brandRef} className="loader-brand">
        <h1 className="loader-title">Tile Studio</h1>
        <p className="loader-subtitle">3D Showroom · Powered by Axiom</p>
      </div>

      {/* Razor-Thin Horizontal Progress Indicator */}
      <div ref={progressRef} className="loader-progress-wrap">
        <div className="loader-track">
          <div 
            className="loader-bar" 
            style={{ transform: `scaleX(${smoothProgress / 100})` }}
          />
        </div>
        
        <div className="loader-meta-row">
          <span className="loader-status">{statusText}</span>
          <span className="loader-percentage">{smoothProgress}%</span>
        </div>
      </div>
    </div>
  );
}
