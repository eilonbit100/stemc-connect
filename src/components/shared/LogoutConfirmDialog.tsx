import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/hooks/useAuth';

interface LogoutConfirmDialogProps {
  variant?: 'icon' | 'button' | 'full';
  className?: string;
  redirectTo?: string;
}

export function LogoutConfirmDialog({ 
  variant = 'button', 
  className,
  redirectTo = '/auth'
}: LogoutConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate(redirectTo, { replace: true });
  };

  return (
    <>
      {variant === 'icon' && (
        <Button variant="ghost" size="icon" className={className} onClick={() => setOpen(true)}>
          <LogOut className="h-5 w-5" />
        </Button>
      )}
      
      {variant === 'button' && (
        <Button variant="ghost" size="sm" className={className} onClick={() => setOpen(true)}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline mr-2">התנתק</span>
        </Button>
      )}

      {variant === 'full' && (
        <Button variant="ghost" className={className} onClick={() => setOpen(true)}>
          <LogOut className="h-4 w-4" />
          <span className="hidden xs:inline mr-2">התנתק</span>
        </Button>
      )}

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <LogOut className="h-5 w-5" />
              התנתקות מהמערכת
            </AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              האם אתה בטוח שברצונך להתנתק?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={handleSignOut}>
              התנתק
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
