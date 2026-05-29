import React, { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import gsap from 'gsap';

export default function Loader({ onComplete }) {
  const { active, progress, loaded, total } = useProgress();
  const containerRef = useRef(null);
  const brandRef = useRef(null);
  const progressRef = useRef(null);
  const [statusText, setStatusText] = useState('Calibrating natural studio illumination...');

  // Smooth local progress value to prevent rapid jumps
  const [smoothProgress, setSmoothProgress] = useState(0);

  useEffect(() => {
    // Animate progress smoothly
    gsap.to({ val: smoothProgress }, {
      val: progress,
      duration: 0.4,
      ease: 'power1.out',
      onUpdate: function () {
        setSmoothProgress(Math.min(Math.round(this.targets()[0].val), 100));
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
      const tl = gsap.timeline({
        onComplete: () => {
          if (onComplete) onComplete();
        }
      });

      // 1. Fade out typographic assets & bar first
      tl.to([brandRef.current, progressRef.current], {
        opacity: 0,
        y: -15,
        duration: 0.6,
        ease: 'power3.in',
        stagger: 0.1
      });

      // 2. Heavy silk vertical curtain slide-up
      tl.to(containerRef.current, {
        yPercent: -100,
        duration: 1.2,
        ease: 'power4.inOut',
      });

      // 3. Hide completely from viewport interaction
      tl.set(containerRef.current, { visibility: 'hidden' });
    }
  }, [smoothProgress, onComplete]);

  return (
    <div ref={containerRef} className="loader-container">
      {/* Editorial Branding */}
      <div ref={brandRef} className="loader-brand">
        <h1 className="loader-title">Orientbell</h1>
        <p className="loader-subtitle">3D Showroom · Powered by Axiom</p>
      </div>

      {/* Razor-Thin Horizontal Progress Indicator */}
      <div ref={progressRef} className="loader-progress-wrap">
        <div className="loader-track">
          <div 
            className="loader-bar" 
            style={{ width: `${smoothProgress}%` }}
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
