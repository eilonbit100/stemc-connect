import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, User, ArrowRight, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useGroupMembers } from '@/hooks/useGroupMembers';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { GroupChatButton } from './GroupChatButton';
import { FloatingIconsBackground } from '@/components/FloatingIconsBackground';
import { ThemePicker } from './ThemePicker';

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

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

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
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-rubik font-bold text-gradient">StemC</h1>
              <p className="text-xs text-muted-foreground">בית ספר קיסריה</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <ThemePicker />
            <NotificationBell />
            <div className="flex flex-col items-end gap-0.5">
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground font-medium">{profile?.full_name || 'תלמיד'}</span>
              </div>
              {profile?.group_number && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-help">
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
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline mr-2">התנתק</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Page Title Bar */}
      {(title || showBackButton) && (
        <div className="border-b bg-card/50">
          <div className="container flex items-center gap-4 px-4 py-3">
            {showBackButton && (
              <Button variant="ghost" size="sm" onClick={handleBack}>
                <ArrowRight className="h-4 w-4 ml-1" />
                חזרה
              </Button>
            )}
            {title && (
              <h2 className="text-xl font-rubik font-bold text-foreground">{title}</h2>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container px-4 py-6 relative z-10">
        {children}
      </main>

      {/* Floating Actions */}
      <GroupChatButton />
    </div>
  );
}
