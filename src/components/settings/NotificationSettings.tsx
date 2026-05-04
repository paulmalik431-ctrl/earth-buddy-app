/**
 * Notification Settings Component
 * 
 * Provides toggles for push, email, and SMS notification preferences.
 * SMS requires phone verification via OTP before enabling.
 */

import { useState, useEffect } from 'react';
import { Bell, Mail, MessageSquare, Check, Loader2, X } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuthSession } from '@/hooks/useAuthSession';

interface NotificationPreferences {
  push_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  phone_e164: string | null;
  phone_verified: boolean;
}

export function NotificationSettings() {
  const { userId, isLoading: authLoading } = useAuthSession();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Phone verification state
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!userId) {
      setIsLoading(false);
      return;
    }
    fetchPreferences(userId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, userId]);

  const fetchPreferences = async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from('user_mining_status')
        .select('push_enabled, email_enabled, sms_enabled, phone_e164, phone_verified')
        .eq('user_id', uid)
        .maybeSingle();

      if (error) throw error;

      setPreferences(data || {
        push_enabled: true,
        email_enabled: true,
        sms_enabled: false,
        phone_e164: null,
        phone_verified: false,
      });
    } catch (error) {
      console.error('Error fetching preferences:', error);
      toast.error('Failed to load notification settings');
    } finally {
      setIsLoading(false);
    }
  };

  const updatePreference = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!preferences) return;
    if (!userId) {
      toast.error('Not authenticated');
      return;
    }

    // For SMS, require phone verification first
    if (key === 'sms_enabled' && value && !preferences.phone_verified) {
      setShowPhoneInput(true);
      return;
    }

    setIsSaving(true);
    try {
      const params: Record<string, boolean> = {};
      if (key === 'push_enabled') params.p_push_enabled = value;
      if (key === 'email_enabled') params.p_email_enabled = value;
      if (key === 'sms_enabled') params.p_sms_enabled = value;

      const { error } = await supabase.rpc('update_notification_preferences', params);

      if (error) throw error;

      setPreferences(prev => prev ? { ...prev, [key]: value } : null);
      toast.success('Settings updated');
    } catch (error) {
      console.error('Error updating preference:', error);
      toast.error('Failed to update settings');
    } finally {
      setIsSaving(false);
    }
  };

  const sendVerificationCode = async () => {
    if (!phoneNumber.startsWith('+')) {
      toast.error('Please enter phone number in E.164 format (e.g., +1234567890)');
      return;
    }

    setIsVerifying(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('verify-phone', {
        body: { action: 'send', phone: phoneNumber },
      });

      if (response.error) throw response.error;

      setIsOtpSent(true);
      toast.success('Verification code sent!');
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      toast.error(error.message || 'Failed to send verification code');
    } finally {
      setIsVerifying(false);
    }
  };

  const verifyOtp = async () => {
    if (otpCode.length !== 6) {
      toast.error('Please enter the 6-digit code');
      return;
    }

    setIsVerifying(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('verify-phone', {
        body: { action: 'verify', phone: phoneNumber, code: otpCode },
      });

      if (response.error) throw response.error;

      // Refresh preferences
      if (userId) await fetchPreferences(userId);
      
      setShowPhoneInput(false);
      setIsOtpSent(false);
      setPhoneNumber('');
      setOtpCode('');
      toast.success('Phone verified! SMS reminders enabled.');
    } catch (error: any) {
      console.error('Error verifying OTP:', error);
      toast.error(error.message || 'Failed to verify code');
    } finally {
      setIsVerifying(false);
    }
  };

  const cancelPhoneVerification = () => {
    setShowPhoneInput(false);
    setIsOtpSent(false);
    setPhoneNumber('');
    setOtpCode('');
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 bg-card rounded-[14px]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
        Notification Preferences
      </h3>

      {/* Push Notifications */}
      <div className="flex items-center justify-between p-4 bg-card rounded-[14px] border border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Bell className="w-5 h-5 text-primary" strokeWidth={2} />
          </div>
          <div>
            <p className="font-medium text-foreground">Push Reminders</p>
            <p className="text-xs text-muted-foreground">Get notified when earning ends</p>
          </div>
        </div>
        <Switch
          checked={preferences?.push_enabled ?? true}
          onCheckedChange={(checked) => updatePreference('push_enabled', checked)}
          disabled={isSaving}
        />
      </div>

      {/* Email Notifications */}
      <div className="flex items-center justify-between p-4 bg-card rounded-[14px] border border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center">
            <Mail className="w-5 h-5 text-info" strokeWidth={2} />
          </div>
          <div>
            <p className="font-medium text-foreground">Email Reminders</p>
            <p className="text-xs text-muted-foreground">Receive inactivity reminders</p>
          </div>
        </div>
        <Switch
          checked={preferences?.email_enabled ?? true}
          onCheckedChange={(checked) => updatePreference('email_enabled', checked)}
          disabled={isSaving}
        />
      </div>

      {/* SMS Notifications */}
      <div className="p-4 bg-card rounded-[14px] border border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-success" strokeWidth={2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium text-foreground">SMS Reminders</p>
                {preferences?.phone_verified && (
                  <span className="text-xs bg-success/20 text-success px-1.5 py-0.5 rounded">
                    Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {preferences?.phone_verified 
                  ? `Sending to ${preferences.phone_e164}` 
                  : 'Requires phone verification'}
              </p>
            </div>
          </div>
          <Switch
            checked={preferences?.sms_enabled ?? false}
            onCheckedChange={(checked) => updatePreference('sms_enabled', checked)}
            disabled={isSaving}
          />
        </div>

        {/* Phone Verification UI */}
        {showPhoneInput && (
          <div className="pt-3 border-t border-border space-y-3">
            {!isOtpSent ? (
              <>
                <Label className="text-xs text-muted-foreground">
                  Enter your phone number (E.164 format)
                </Label>
                <div className="flex gap-2">
                  <Input
                    type="tel"
                    placeholder="+1234567890"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    onClick={sendVerificationCode}
                    disabled={isVerifying || !phoneNumber}
                    size="sm"
                  >
                    {isVerifying ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Send Code'
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={cancelPhoneVerification}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Label className="text-xs text-muted-foreground">
                  Enter the 6-digit code sent to {phoneNumber}
                </Label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="flex-1"
                    maxLength={6}
                  />
                  <Button
                    onClick={verifyOtp}
                    disabled={isVerifying || otpCode.length !== 6}
                    size="sm"
                  >
                    {isVerifying ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={cancelPhoneVerification}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <button
                  onClick={() => setIsOtpSent(false)}
                  className="text-xs text-primary hover:underline"
                >
                  Use a different number
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center pt-2">
        Max 1 reminder per 24 hours. We'll never spam you.
      </p>
    </div>
  );
}
