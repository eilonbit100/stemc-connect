import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2, Shield } from 'lucide-react';
import { useTeacherPermission, useUpdateTeacherPermission } from '@/hooks/useTeacherPermissions';

interface TeacherPermissionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacherId: string;
  teacherName: string;
}

export function TeacherPermissionsDialog({
  open,
  onOpenChange,
  teacherId,
  teacherName,
}: TeacherPermissionsDialogProps) {
  const { data: permission, isLoading } = useTeacherPermission(teacherId);
  const updatePermission = useUpdateTeacherPermission();
  
  const [canManageQuestions, setCanManageQuestions] = useState(false);

  useEffect(() => {
    if (permission) {
      setCanManageQuestions(permission.can_manage_questions);
    } else {
      setCanManageQuestions(false);
    }
  }, [permission]);

  const handleSave = async () => {
    await updatePermission.mutateAsync({
      teacherId,
      canManageQuestions,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            הרשאות מורה - {teacherName}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
              <div className="space-y-1">
                <Label htmlFor="manage-questions" className="text-base font-medium">
                  ניהול שאלות
                </Label>
                <p className="text-sm text-muted-foreground">
                  מאפשר למורה להוסיף, לערוך ולמחוק שאלות
                </p>
              </div>
              <Switch
                id="manage-questions"
                checked={canManageQuestions}
                onCheckedChange={setCanManageQuestions}
              />
            </div>

            <p className="text-xs text-muted-foreground text-center">
              הרשאות נוספות יתווספו בעתיד
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            ביטול
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={updatePermission.isPending}
            className="gradient-primary"
          >
            {updatePermission.isPending && (
              <Loader2 className="h-4 w-4 ml-2 animate-spin" />
            )}
            שמור
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
