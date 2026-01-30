import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, User, ArrowRight, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useGroupMembers } from '@/hooks/useGroupMembers';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { GroupChatButton } from './GroupChatButton';
import { FloatingIconsBackground } from '@/components/FloatingIconsBackground';
import { LogoutConfirmDialog } from '@/components/shared/LogoutConfirmDialog';
import { MaxAvatar } from '@/components/max/MaxAvatar';
import { MaxChatPanel } from '@/components/max/MaxChatPanel';

interface StudentLayoutProps {
  children: ReactNode;
  title?: string;
  showBackButton?: boolean;
  backPath?: string;
}

export function StudentLayout({ children, title, showBackButton, backPath }: StudentLayoutProps) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { data: groupMembers = [] } = useGroupMembers();


  const handleBack = () => {
    if (backPath) {
      navigate(backPath);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen gradient-hero relative overflow-hidden">
      <FloatingIconsBackground />
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 relative">
        <div className="container flex h-14 xs:h-16 items-center justify-between px-3 xs:px-4">
          <div className="flex items-center gap-2 xs:gap-3">
            <span className="text-2xl xs:text-3xl">🎓</span>
            <div>
              <h1 className="text-base xs:text-lg font-rubik font-bold text-gradient">StemC</h1>
              <p className="text-xs text-muted-foreground hidden xs:block">בית ספר קיסריה</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 xs:gap-4">
            <NotificationBell />
            <div className="flex flex-col items-end gap-0.5">
              <div className="flex items-center gap-1.5 text-xs xs:text-sm">
                <User className="h-3.5 w-3.5 xs:h-4 xs:w-4 text-muted-foreground" />
                <span className="text-foreground font-medium max-w-[60px] xs:max-w-[100px] sm:max-w-none truncate">{profile?.full_name || 'תלמיד'}</span>
              </div>
              {profile?.group_number && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground cursor-help">
                        <Users className="h-3 w-3" />
                        <span>קבוצה {profile.group_number}</span>
                        {groupMembers.length > 0 && (
                          <span className="text-primary">({groupMembers.length + 1} חברים)</span>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" align="end" className="max-w-xs">
                      <div className="text-sm">
                        <p className="font-medium mb-1">חברי הקבוצה:</p>
                        <ul className="space-y-0.5">
                          <li className="text-primary">{profile.full_name} (את/ה)</li>
                          {groupMembers.map((member) => (
                            <li key={member.user_id}>{member.full_name || 'תלמיד'}</li>
                          ))}
                        </ul>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <LogoutConfirmDialog 
              variant="full" 
              className="h-8 w-8 xs:h-9 xs:w-auto xs:px-3" 
            />
          </div>
        </div>
      </header>

      {/* Page Title Bar */}
      {(title || showBackButton) && (
        <div className="border-b bg-card/50">
          <div className="container flex items-center gap-2 xs:gap-4 px-3 xs:px-4 py-2 xs:py-3">
            {showBackButton && (
              <Button variant="ghost" size="sm" onClick={handleBack} className="h-8 px-2 xs:px-3 text-xs xs:text-sm">
                <ArrowRight className="h-3 w-3 xs:h-4 xs:w-4 ml-1" />
                <span className="hidden xs:inline">חזרה</span>
              </Button>
            )}
            {title && (
              <h2 className="text-lg xs:text-xl font-rubik font-bold text-foreground truncate">{title}</h2>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container px-3 xs:px-4 py-4 xs:py-6 relative z-10">
        {children}
      </main>

      {/* Floating Actions */}
      <GroupChatButton />
      
      {/* Max AI Avatar & Chat Panel */}
      <MaxAvatar />
      <MaxChatPanel />
    </div>
  );
}
