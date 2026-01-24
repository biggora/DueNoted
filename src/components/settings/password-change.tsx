'use client';

import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Lock } from 'lucide-react';
import { PasswordStrengthIndicator } from '@/components/shared/password-strength-indicator';
import { useLocale } from '@/providers/locale-provider';
import { toast } from 'sonner';

export function PasswordChange() {
  const { t } = useLocale();
  const [passwordChange, setPasswordChange] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handlePasswordChange = async () => {
    if (passwordChange.newPassword !== passwordChange.confirmPassword) {
      toast.error(t('settings.passwordMismatch', 'Passwords do not match'));
      return;
    }

    if (passwordChange.newPassword.length < 8) {
      toast.error(t('settings.passwordLength', 'Password must be at least 8 characters'));
      return;
    }

    setIsChangingPassword(true);
    try {
      const response = await fetch('/api/auth/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordChange.currentPassword,
          newPassword: passwordChange.newPassword,
        }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('settings.passwordSuccess', 'Password changed successfully'));
        setPasswordChange({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        toast.error(data.message || t('settings.passwordError', 'Failed to change password'));
      }
    } catch {
      toast.error(t('settings.passwordError', 'Failed to change password'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="currentPassword">{t('settings.currentPassword', 'Current Password')}</Label>
        <Input
          id="currentPassword"
          type="password"
          value={passwordChange.currentPassword}
          onChange={(e) =>
            setPasswordChange({ ...passwordChange, currentPassword: e.target.value })
          }
          placeholder={t('settings.enterCurrentPassword', 'Enter current password')}
          className="bg-background"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="newPassword">{t('settings.newPassword', 'New Password')}</Label>
        <Input
          id="newPassword"
          type="password"
          value={passwordChange.newPassword}
          onChange={(e) => setPasswordChange({ ...passwordChange, newPassword: e.target.value })}
          placeholder={t('settings.enterNewPassword', 'Enter new password')}
          className="bg-background"
        />
        <PasswordStrengthIndicator password={passwordChange.newPassword} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">
          {t('settings.confirmPassword', 'Confirm New Password')}
        </Label>
        <Input
          id="confirmPassword"
          type="password"
          value={passwordChange.confirmPassword}
          onChange={(e) =>
            setPasswordChange({ ...passwordChange, confirmPassword: e.target.value })
          }
          placeholder={t('settings.confirmNewPassword', 'Confirm new password')}
          className="bg-background"
        />
      </div>

      <div className="pt-4">
        <Button onClick={handlePasswordChange} disabled={isChangingPassword} className="w-full">
          {isChangingPassword ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              {t('settings.changing', 'Changing...')}
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 mr-2" />
              {t('settings.changePassword', 'Change Password')}
            </>
          )}
        </Button>
      </div>
    </>
  );
}
