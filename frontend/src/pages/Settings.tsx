import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { User, Trash2, Bell, Mail, LogOut, Globe, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { ConnectGmail } from "@/components/ConnectGmail";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { BrandLogo } from "@/components/BrandLogo";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from 'react-i18next';

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white border border-[#E4E4E7] rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-5 pt-5 pb-3 border-b border-[#F4F4F5]">
      <p className="text-xs font-bold text-[#71717A] uppercase tracking-widest">{children}</p>
    </div>
  );
}

export default function Settings() {
  const { t } = useTranslation(['settings', 'common']);
  const [emailTracking, setEmailTracking] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string>();
  const { user, logout, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (user?.gmail_connected) {
      setGmailConnected(true);
      setGmailEmail(user.gmail_email);
    }
  }, [user]);

  useEffect(() => {
    const gmailConnectedParam = searchParams.get('gmail_connected');
    const gmailEmailParam = searchParams.get('gmail_email');
    const gmailError = searchParams.get('gmail_error');

    if (gmailConnectedParam === 'true' && gmailEmailParam) {
      setGmailConnected(true);
      setGmailEmail(gmailEmailParam);
      toast.success(`Gmail connected: ${gmailEmailParam}`);
      refreshUser?.();
      setSearchParams({});
    } else if (gmailError) {
      const errorMessages: Record<string, string> = {
        no_code: 'No authorization code received',
        no_token: 'Authentication required',
        exchange_failed: 'Failed to exchange authorization code',
        no_email: 'Failed to fetch Gmail address',
        invalid_token: 'Invalid authentication token',
        unknown: 'An error occurred connecting Gmail'
      };
      toast.error(errorMessages[gmailError] || 'Gmail connection failed');
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, refreshUser]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
  };

  const handleGmailConnectSuccess = (email: string) => {
    setGmailConnected(true);
    setGmailEmail(email);
  };

  const handleGmailDisconnectSuccess = () => {
    setGmailConnected(false);
    setGmailEmail(undefined);
  };

  return (
    <div className="min-h-screen w-full">
      {/* Mobile topbar */}
      <div className="lg:hidden bg-white border-b border-[#E4E4E7] px-5 py-3 sticky top-0 z-40">
        <div className="flex items-center justify-between">
          <BrandLogo size="sm" />
          <span className="text-sm font-semibold text-[#71717A]">{t('common:navigation.settings')}</span>
        </div>
      </div>

      <div className="p-4 lg:p-8 space-y-5 max-w-2xl lg:mx-auto">
        {/* Desktop header */}
        <div className="hidden lg:block mb-2">
          <h1 className="text-2xl font-bold text-[#09090B] tracking-tight">{t('common:navigation.settings')}</h1>
          <p className="text-sm text-[#71717A] mt-0.5">Manage your account and preferences</p>
        </div>

        {/* Profile */}
        <SectionCard>
          <SectionTitle>{t('settings:account_title')}</SectionTitle>
          <div className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#E8F1EB] flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5 text-[#1B6B47]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[#09090B] text-sm truncate">{user?.email || "User"}</p>
              <p className="text-xs text-[#71717A] mt-0.5">{t('settings:free_plan')}</p>
            </div>
            <button className="flex-shrink-0 text-xs font-semibold text-[#3BAA73] border border-[#C8DDD0] rounded-lg px-3 py-1.5 hover:bg-[#E8F1EB] transition-colors">
              {t('common:actions.edit')}
            </button>
          </div>
        </SectionCard>

        {/* Language */}
        <SectionCard>
          <SectionTitle>{t('settings:language_title')}</SectionTitle>
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] flex items-center justify-center flex-shrink-0">
                <Globe className="w-4 h-4 text-[#71717A]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#09090B]">{t('settings:language_label')}</p>
                <p className="text-xs text-[#71717A]">{t('settings:language_description')}</p>
              </div>
            </div>
            <div className="flex-shrink-0">
              <LanguageSwitcher />
            </div>
          </div>
        </SectionCard>

        {/* Gmail Integration */}
        <SectionCard>
          <SectionTitle>{t('settings:email_integration_title')}</SectionTitle>
          <div className="p-5">
            <ConnectGmail
              gmailEmail={gmailEmail || user?.gmail_email}
              gmailConnected={gmailConnected || user?.gmail_connected}
              onConnectSuccess={handleGmailConnectSuccess}
              onDisconnectSuccess={handleGmailDisconnectSuccess}
            />
          </div>
        </SectionCard>

        {/* Preferences */}
        <SectionCard>
          <SectionTitle>{t('settings:preferences_title')}</SectionTitle>
          <div className="divide-y divide-[#F4F4F5]">
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] flex items-center justify-center flex-shrink-0">
                  <Mail className="w-4 h-4 text-[#71717A]" />
                </div>
                <div className="min-w-0">
                  <Label className="text-sm font-semibold text-[#09090B] block">{t('settings:email_tracking_label')}</Label>
                  <p className="text-xs text-[#71717A]">{t('settings:email_tracking_description')}</p>
                </div>
              </div>
              <Switch checked={emailTracking} onCheckedChange={setEmailTracking} className="flex-shrink-0" />
            </div>
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] flex items-center justify-center flex-shrink-0">
                  <Bell className="w-4 h-4 text-[#71717A]" />
                </div>
                <div className="min-w-0">
                  <Label className="text-sm font-semibold text-[#09090B] block">{t('settings:notifications_label')}</Label>
                  <p className="text-xs text-[#71717A]">{t('settings:notifications_description')}</p>
                </div>
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} className="flex-shrink-0" />
            </div>
          </div>
        </SectionCard>

        {/* Account Actions */}
        <SectionCard>
          <SectionTitle>{t('settings:account_actions_title')}</SectionTitle>
          <div className="divide-y divide-[#F4F4F5]">
            <button
              onClick={handleLogout}
              className="w-full p-5 flex items-center gap-3 hover:bg-[#FAFAFA] transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] flex items-center justify-center flex-shrink-0">
                <LogOut className="w-4 h-4 text-[#71717A]" />
              </div>
              <span className="flex-1 text-sm font-semibold text-[#09090B]">{t('settings:sign_out')}</span>
              <ChevronRight className="w-4 h-4 text-[#71717A] flex-shrink-0" />
            </button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="w-full p-5 flex items-center gap-3 hover:bg-[#FFF5F5] transition-colors text-left">
                  <div className="w-9 h-9 rounded-lg bg-[#FEE2E2] flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-4 h-4 text-[#EF4444]" />
                  </div>
                  <span className="flex-1 text-sm font-semibold text-[#EF4444]">{t('settings:delete_account')}</span>
                  <ChevronRight className="w-4 h-4 text-[#EF4444]/60 flex-shrink-0" />
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete your account and all associated data. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Yes, delete my account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          <p className="text-xs text-[#71717A] text-center px-5 pb-4">
            {t('settings:delete_account_warning')}
          </p>
        </SectionCard>
      </div>
    </div>
  );
}
