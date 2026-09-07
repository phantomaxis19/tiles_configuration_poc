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
    // If progress hits 100 (or close, and active is false)
    if (smoothProgress === 100) {
      const tl = gsap.timeline();

      // 1. Slow, elegant fade out of typographic brand assets & progress bar
      tl.to([brandRef.current, progressRef.current], {
        opacity: 0,
        y: -20,
        duration: 1.0,
        ease: 'power2.inOut',
        stagger: 0.15
      });

      // 2. Heavy, slow vertical curtain slide-up with a brief dramatic pause (delay: 0.3s)
      tl.to(containerRef.current, {
        yPercent: -100,
        duration: 2.2,
        ease: 'power2.inOut',
        delay: 0.3,
        onStart: () => {
          if (onRevealStart) onRevealStart();
        },
        onComplete: () => {
          // Trigger camera sweep & UI mount after the curtain has fully exited the viewport
          if (onComplete) onComplete();
        }
      });

      // 3. Hide completely from viewport interaction
      tl.set(containerRef.current, { visibility: 'hidden' });
    }
  }, [smoothProgress, onComplete]);

  return (
    <div ref={containerRef} className="loader-container">
      {/* Editorial Branding */}
      <div ref={brandRef} className="loader-brand">
        <h1 className="loader-title">Anuj Tiles</h1>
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
