import React from "react";


interface FullscreenVideoProps {
  src: string;
  poster?: string;
  className?: string;
}

const FullscreenVideo: React.FC<FullscreenVideoProps> = ({ src, poster, className }) => {
  return (
    <div className={"fixed inset-0 -z-10 overflow-hidden " + (className ?? "") } aria-hidden="true">
      {poster ? (
        <div className="h-full w-full animate-kenburns">
          <img 
            src={poster} 
            alt="" 
            className="h-full w-full object-cover"
            style={{ filter: 'contrast(1.25) saturate(1.6) brightness(0.95) hue-rotate(-8deg)' }}
          />
        </div>
      ) : (
        <video
          className="h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster={poster}
        >
          <source src={src} type="video/mp4" />
          <source src={src.replace('.mp4', '.webm')} type="video/webm" />
        </video>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/20 pointer-events-none" />
    </div>
  );
};

export default FullscreenVideo;
