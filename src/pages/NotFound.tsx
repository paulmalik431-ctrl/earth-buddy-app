import { useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 gap-3">
      <h1 className="text-5xl font-bold text-foreground">404</h1>
      <p className="text-lg text-foreground font-medium">Page not found</p>
      <p className="text-sm text-muted-foreground text-center max-w-xs">
        This page doesn't exist or has been moved.
      </p>
      <button
        onClick={() => navigate("/home")}
        className="mt-4 px-6 py-3 rounded-xl bg-primary text-primary-foreground 
                   font-semibold text-sm active:scale-95 transition-transform 
                   touch-manipulation"
      >
        Go Home
      </button>
    </div>
  );
};

export default NotFound;
