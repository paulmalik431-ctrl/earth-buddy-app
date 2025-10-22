import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Lock, Unlock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LocationLockProps {
  onLocationChange: (position: GeolocationPosition | null, isLocked: boolean) => void;
  accuracyThreshold?: number;
  className?: string;
}

const LocationLock = ({ 
  onLocationChange, 
  accuracyThreshold = 20,
  className = ""
}: LocationLockProps) => {
  const [currentPosition, setCurrentPosition] = useState<GeolocationPosition | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<number | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    startLocationWatch();

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  const startLocationWatch = () => {
    const id = navigator.geolocation.watchPosition(
      (position) => {
        setCurrentPosition(position);
        setError(null);
        setIsUpdating(false);
        
        // Auto-lock if accuracy is good enough
        const newIsLocked = position.coords.accuracy <= accuracyThreshold;
        setIsLocked(newIsLocked);
        
        onLocationChange(position, newIsLocked);
      },
      (error) => {
        console.error('Location error:', error);
        setError(getLocationErrorMessage(error));
        setIsUpdating(false);
        onLocationChange(null, false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );

    setWatchId(id);
  };

  const getLocationErrorMessage = (error: GeolocationPositionError): string => {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'Location access denied. Please enable location permissions.';
      case error.POSITION_UNAVAILABLE:
        return 'Location information unavailable.';
      case error.TIMEOUT:
        return 'Location request timed out.';
      default:
        return 'An unknown location error occurred.';
    }
  };

  const refreshLocation = () => {
    setIsUpdating(true);
    setError(null);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentPosition(position);
        setIsUpdating(false);
        
        const newIsLocked = position.coords.accuracy <= accuracyThreshold;
        setIsLocked(newIsLocked);
        
        onLocationChange(position, newIsLocked);
      },
      (error) => {
        setError(getLocationErrorMessage(error));
        setIsUpdating(false);
        onLocationChange(null, false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const formatCoordinate = (coord: number): string => {
    return coord.toFixed(6);
  };

  const getAccuracyColor = (accuracy: number | undefined): string => {
    if (!accuracy) return 'text-muted-foreground';
    if (accuracy <= accuracyThreshold) return 'text-green-600';
    if (accuracy <= accuracyThreshold * 2) return 'text-orange-600';
    return 'text-red-600';
  };

  const getAccuracyBadgeVariant = (accuracy: number | undefined): "default" | "secondary" | "destructive" | "outline" => {
    if (!accuracy) return 'outline';
    if (accuracy <= accuracyThreshold) return 'default';
    if (accuracy <= accuracyThreshold * 2) return 'secondary';
    return 'destructive';
  };

  return (
    <Card className={`${className}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Location Lock</span>
          </div>
          
          <div className="flex items-center space-x-2">
            {isLocked ? (
              <Lock className="w-4 h-4 text-green-600" />
            ) : (
              <Unlock className="w-4 h-4 text-orange-600" />
            )}
            
            <Button
              variant="ghost"
              size="sm"
              onClick={refreshLocation}
              disabled={isUpdating}
              className="h-6 w-6 p-0"
            >
              <RefreshCw className={`w-3 h-3 ${isUpdating ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {error ? (
          <div className="text-xs text-red-600 mb-2">
            {error}
          </div>
        ) : currentPosition ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Accuracy:</span>
              <Badge 
                variant={getAccuracyBadgeVariant(currentPosition.coords.accuracy)}
                className="text-xs"
              >
                ±{currentPosition.coords.accuracy?.toFixed(0)}m
              </Badge>
            </div>
            
            <div className="text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Lat:</span>
                <span className="font-mono">
                  {formatCoordinate(currentPosition.coords.latitude)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Lng:</span>
                <span className="font-mono">
                  {formatCoordinate(currentPosition.coords.longitude)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <span className="text-xs text-muted-foreground">Status:</span>
              <Badge 
                variant={isLocked ? "default" : "secondary"}
                className="text-xs"
              >
                {isLocked ? 'Locked' : `Need <${accuracyThreshold}m`}
              </Badge>
            </div>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground text-center py-2">
            {isUpdating ? 'Getting location...' : 'Location not available'}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LocationLock;