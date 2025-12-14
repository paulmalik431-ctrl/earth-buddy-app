import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Bell, BellOff } from 'lucide-react';
import { notificationService } from '@/services/notificationService';

export const NotificationPermissionPrompt = () => {
  const [showPrompt, setShowPrompt] = useState(false);
  const [hasAsked, setHasAsked] = useState(false);

  useEffect(() => {
    // Check if we've already asked for permissions
    const alreadyAsked = localStorage.getItem('notification_permission_asked');
    if (alreadyAsked) {
      setHasAsked(true);
      return;
    }

    // Check current permission status
    const checkPermissions = async () => {
      const hasPermission = await notificationService.checkPermissions();
      if (!hasPermission) {
        // Delay prompt to not overwhelm on first load
        setTimeout(() => setShowPrompt(true), 3000);
      }
    };

    checkPermissions();
  }, []);

  const handleEnable = async () => {
    const granted = await notificationService.requestPermissions();
    localStorage.setItem('notification_permission_asked', 'true');
    setShowPrompt(false);
    setHasAsked(true);

    if (granted) {
      // Send a test notification
      await notificationService.sendInstantNotification(
        '🔔 Notifications Enabled!',
        'You\'ll receive reminders when your mining session ends.'
      );
    }
  };

  const handleSkip = () => {
    localStorage.setItem('notification_permission_asked', 'true');
    setShowPrompt(false);
    setHasAsked(true);
  };

  if (hasAsked || !showPrompt) return null;

  return (
    <Dialog open={showPrompt} onOpenChange={setShowPrompt}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Enable Mining Reminders?
          </DialogTitle>
          <DialogDescription>
            Get notified when your 24-hour mining session ends so you never miss claiming your E-coins!
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/10 border border-primary/20">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-lg">⛏️</span>
            </div>
            <div>
              <div className="font-medium text-sm">Mining Complete Alert</div>
              <div className="text-xs text-muted-foreground">
                Notifies you when your session ends
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <span className="text-lg">⏰</span>
            </div>
            <div>
              <div className="font-medium text-sm">5-Minute Warning</div>
              <div className="text-xs text-muted-foreground">
                Reminder before session expires
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={handleSkip}
            className="flex-1"
          >
            <BellOff className="w-4 h-4 mr-2" />
            Not Now
          </Button>
          <Button 
            variant="default" 
            onClick={handleEnable}
            className="flex-1"
          >
            <Bell className="w-4 h-4 mr-2" />
            Enable
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
