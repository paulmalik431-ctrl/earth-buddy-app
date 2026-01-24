import React, { useState, useEffect } from "react";

interface FullscreenVideoProps {
  src: string;
  poster?: string;
  className?: string;
}

const FullscreenVideo: React.FC<FullscreenVideoProps> = ({ src, poster, className }) => {
  // Defer video loading until after first paint
  const [showVideo, setShowVideo] = useState(false);
  
  useEffect(() => {
    // Load video after 2 seconds to prioritize first paint
    const timer = setTimeout(() => setShowVideo(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={"fixed inset-0 -z-10 overflow-hidden " + (className ?? "")} aria-hidden="true">
      {/* Always show poster first for instant load */}
      {poster && (
        <img 
          src={poster} 
          alt="" 
          className="h-full w-full object-cover"
          loading="eager"
        />
      )}
      
      {/* Lazy load video only after first paint */}
      {showVideo && !poster && (
        <video
          className="h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="none"
        >
          <source src={src} type="video/mp4" />
        </video>
      )}
      
      {/* Simple gradient overlay - no blur */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/30 pointer-events-none" />
    </div>
  );
};

export default FullscreenVideo;