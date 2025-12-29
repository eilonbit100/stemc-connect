import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, User, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface StudentLayoutProps {
  children: ReactNode;
  title?: string;
  showBackButton?: boolean;
  backPath?: string;
}

export function StudentLayout({ children, title, showBackButton, backPath }: StudentLayoutProps) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gradient">StemC</h1>
              <p className="text-xs text-muted-foreground">בית ספר קיסריה</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{profile?.full_name || 'תלמיד'}</span>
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
              <h2 className="text-xl font-bold text-foreground">{title}</h2>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container px-4 py-6">
        {children}
      </main>
    </div>
  );
}
