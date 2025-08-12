import React, { useEffect, useState } from "react";
import heroPoster from "@/assets/eco-hero.jpg";


interface FullscreenVideoProps {
  src: string;
  poster?: string;
  className?: string;
}

const FullscreenVideo: React.FC<FullscreenVideoProps> = ({ src, poster, className }) => {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // Reset loaded state when source changes to trigger fade-in
    setLoaded(false)
  }, [src])

  const effectivePoster = poster ?? heroPoster

  return (
    <div className={"fixed inset-0 -z-10 overflow-hidden " + (className ?? "") } aria-hidden="true">
      {/* Poster fallback to avoid black flashes while video loads */}
      <img
        src={effectivePoster}
        alt="Background poster"
        className="absolute inset-0 h-full w-full object-cover"
        loading="eager"
        aria-hidden
      />

      <video
        key={src}
        className={"h-full w-full object-cover transition-opacity duration-300 " + (loaded ? "opacity-100" : "opacity-0")}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={effectivePoster}
        onCanPlay={() => setLoaded(true)}
        onLoadedData={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      >
        <source src={src} type="video/mp4" />
      </video>

      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/60" />
    </div>
  );
};

export default FullscreenVideo;
