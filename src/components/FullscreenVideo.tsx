import React from "react";


interface FullscreenVideoProps {
  src: string;
  poster?: string;
  className?: string;
}

const FullscreenVideo: React.FC<FullscreenVideoProps> = ({ src, poster, className }) => {
  return (
    <div className={"fixed inset-0 -z-10 overflow-hidden " + (className ?? "") } aria-hidden="true">
      <video
        key={src}
        className="h-full w-full object-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={poster}
      >
        <source src={src} type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/60" />
    </div>
  );
};

export default FullscreenVideo;
