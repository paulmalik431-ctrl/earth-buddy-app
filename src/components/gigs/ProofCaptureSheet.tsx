import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, Video, Upload, MapPin, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface ProofCaptureSheetProps {
  onCapture: (files: File[], location: GeolocationPosition | null) => void;
  onClose: () => void;
  allowMultiple?: boolean;
  allowVideo?: boolean;
  requireLocation?: boolean;
  geofenceCenter?: { lat: number; lng: number };
  geofenceRadius?: number; // meters
}

interface CapturedFile {
  file: File;
  preview: string;
  type: 'photo' | 'video';
  hasExif: boolean;
  location?: GeolocationCoordinates;
}

const ProofCaptureSheet = ({
  onCapture,
  onClose,
  allowMultiple = true,
  allowVideo = true,
  requireLocation = true,
  geofenceCenter,
  geofenceRadius = 100
}: ProofCaptureSheetProps) => {
  const [capturedFiles, setCapturedFiles] = useState<CapturedFile[]>([]);
  const [currentLocation, setCurrentLocation] = useState<GeolocationPosition | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const checkGeofence = (position: GeolocationPosition): boolean => {
    if (!geofenceCenter) return true;
    
    const distance = calculateDistance(
      position.coords.latitude,
      position.coords.longitude,
      geofenceCenter.lat,
      geofenceCenter.lng
    );
    
    return distance <= geofenceRadius;
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon1-lon2) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  const getCurrentLocation = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    });
  };

  const extractExifLocation = async (file: File): Promise<GeolocationCoordinates | null> => {
    // In a real implementation, you would use an EXIF parsing library
    // For now, we'll simulate EXIF extraction
    return new Promise((resolve) => {
      // Simulate EXIF extraction delay
      setTimeout(() => {
        // Mock EXIF data - in reality, extract from file
        if (currentLocation) {
          resolve(currentLocation.coords);
        } else {
          resolve(null);
        }
      }, 500);
    });
  };

  const handleFileCapture = async (files: FileList | null, type: 'photo' | 'video') => {
    if (!files) return;

    setIsCapturing(true);
    
    try {
      // Get current location if required
      let location: GeolocationPosition | null = null;
      if (requireLocation) {
        location = await getCurrentLocation();
        setCurrentLocation(location);
        setLocationAccuracy(location.coords.accuracy);

        // Check geofence if configured
        if (geofenceCenter && !checkGeofence(location)) {
          toast.error(`You must be within ${geofenceRadius}m of the target location`);
          setIsCapturing(false);
          return;
        }
      }

      const newFiles: CapturedFile[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const preview = URL.createObjectURL(file);
        
        // Extract EXIF location
        const exifLocation = await extractExifLocation(file);
        
        newFiles.push({
          file,
          preview,
          type,
          hasExif: !!exifLocation,
          location: exifLocation || undefined
        });
      }

      setCapturedFiles(prev => allowMultiple ? [...prev, ...newFiles] : newFiles);
      toast.success(`${newFiles.length} ${type}(s) captured successfully`);
      
    } catch (error) {
      console.error('Error capturing files:', error);
      toast.error('Failed to capture location or files');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSubmit = () => {
    if (capturedFiles.length === 0) {
      toast.error('Please capture at least one photo or video');
      return;
    }

    if (requireLocation && locationAccuracy && locationAccuracy > 20) {
      toast.error('Location accuracy must be under 20 meters');
      return;
    }

    const files = capturedFiles.map(cf => cf.file);
    onCapture(files, currentLocation);
  };

  const removeCapturedFile = (index: number) => {
    setCapturedFiles(prev => {
      const newFiles = [...prev];
      URL.revokeObjectURL(newFiles[index].preview);
      newFiles.splice(index, 1);
      return newFiles;
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
      <Card className="w-full max-h-[80vh] overflow-y-auto rounded-t-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Capture Proof</span>
            <Button variant="ghost" size="sm" onClick={onClose}>✕</Button>
          </CardTitle>
          
          {/* Location Status */}
          {requireLocation && (
            <div className="flex items-center space-x-2 text-sm">
              <MapPin className="w-4 h-4" />
              <span>Location: </span>
              {currentLocation ? (
                <Badge 
                  variant={locationAccuracy && locationAccuracy <= 20 ? "default" : "destructive"}
                  className="text-xs"
                >
                  ±{locationAccuracy?.toFixed(0)}m
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs">Not acquired</Badge>
              )}
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Capture Buttons */}
          <div className="grid grid-cols-2 gap-4">
            <Button
              variant="outline"
              className="h-16 flex flex-col items-center space-y-1"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCapturing}
            >
              <Camera className="w-6 h-6" />
              <span className="text-xs">Photo</span>
            </Button>

            {allowVideo && (
              <Button
                variant="outline"
                className="h-16 flex flex-col items-center space-y-1"
                onClick={() => videoInputRef.current?.click()}
                disabled={isCapturing}
              >
                <Video className="w-6 h-6" />
                <span className="text-xs">Video</span>
              </Button>
            )}
          </div>

          {/* Captured Files Preview */}
          {capturedFiles.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Captured Files</h4>
              <div className="grid grid-cols-2 gap-2">
                {capturedFiles.map((capturedFile, index) => (
                  <div key={index} className="relative group">
                    {capturedFile.type === 'photo' ? (
                      <img 
                        src={capturedFile.preview} 
                        alt={`Captured ${index + 1}`}
                        className="w-full h-24 object-cover rounded border"
                      />
                    ) : (
                      <video 
                        src={capturedFile.preview}
                        className="w-full h-24 object-cover rounded border"
                        controls={false}
                      />
                    )}
                    
                    {/* EXIF Status */}
                    <div className="absolute top-1 left-1">
                      {capturedFile.hasExif ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-orange-500" />
                      )}
                    </div>

                    {/* Remove Button */}
                    <Button
                      variant="destructive"
                      size="sm"
                      className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                      onClick={() => removeCapturedFile(index)}
                    >
                      ✕
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Requirements */}
          <div className="text-xs text-muted-foreground space-y-1">
            <div className="flex items-center space-x-2">
              <span>Requirements:</span>
            </div>
            <ul className="space-y-1 ml-4">
              <li>• Photos and videos must include GPS data</li>
              {requireLocation && <li>• Location accuracy must be under 20 meters</li>}
              {geofenceCenter && <li>• Must be within {geofenceRadius}m of target location</li>}
              {allowMultiple && <li>• Multiple files supported</li>}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button 
              className="flex-1"
              onClick={handleSubmit}
              disabled={capturedFiles.length === 0 || isCapturing}
            >
              Submit Proof
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={allowMultiple}
        className="hidden"
        onChange={(e) => handleFileCapture(e.target.files, 'photo')}
        capture="environment"
      />
      
      {allowVideo && (
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          multiple={allowMultiple}
          className="hidden"
          onChange={(e) => handleFileCapture(e.target.files, 'video')}
          capture="environment"
        />
      )}
    </div>
  );
};

export default ProofCaptureSheet;