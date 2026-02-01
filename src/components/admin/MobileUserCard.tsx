import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, UserCheck, UserX, Trash2, Eye, EyeOff, Unlock, Key, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

const roleLabels: Record<AppRole, string> = {
  admin: 'מנהל',
  teacher: 'מורה',
  student: 'תלמיד'
};

const roleBadgeVariants: Record<AppRole, 'default' | 'secondary' | 'outline'> = {
  admin: 'default',
  teacher: 'secondary',
  student: 'outline'
};

// Mobile Password Display
function MobilePasswordDisplay({ password }: { password: string | null }) {
  const [showPassword, setShowPassword] = useState(false);
  
  if (!password) return <span className="text-muted-foreground text-xs">-</span>;
  
  return (
    <div className="flex items-center gap-1.5" dir="ltr">
      <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono">
        {showPassword ? password : '••••••'}
      </code>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowPassword(!showPassword)}>
        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}

// Mobile Student Card
interface MobileStudentCardProps {
  student: {
    id: string;
    user_id: string;
    full_name: string | null;
    username: string | null;
    initial_password: string | null;
    group_number: number | null;
    is_open_mode: boolean;
    is_active: boolean;
    class_id: string | null;
  };
  onToggleActive: (userId: string, currentActive: boolean) => void;
  onGroupChange: (userId: string, studentName: string, currentGroup: number | null, newGroup: number | null) => void;
  onOpenModeChange: (userId: string, isOpenMode: boolean) => void;
  onClassChange: (userId: string, studentName: string, currentClassId: string | null) => void;
  onDelete: (userId: string, userName: string) => void;
  onResetPassword: (userId: string, userName: string) => void;
  onResetGroupAnswers?: (classId: string, className: string, groupNumber: number) => void;
  isDemoClass?: boolean;
  className?: string;
}

export function MobileStudentCard({
  student,
  onToggleActive,
  onGroupChange,
  onOpenModeChange,
  onClassChange,
  onDelete,
  onResetPassword,
  onResetGroupAnswers,
  isDemoClass = false,
  className = ''
}: MobileStudentCardProps) {
  return (
    <div className={`bg-gradient-to-br from-card to-muted/20 border border-border/60 rounded-xl p-3.5 space-y-2.5 shadow-sm hover:shadow-md transition-all duration-200 ${!student.is_active ? 'opacity-50' : ''}`}>
      {/* Row 1: Name + Status */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-sm truncate flex-1">{student.full_name || 'ללא שם'}</span>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={student.is_active ? 'default' : 'secondary'} className="text-xs">
            {student.is_active ? 'פעיל' : 'מושבת'}
          </Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-card border shadow-lg z-50">
              <DropdownMenuItem onClick={() => onResetPassword(student.user_id, student.full_name || 'ללא שם')}>
                <Key className="h-4 w-4 ml-2" />
                שנה סיסמה
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onToggleActive(student.user_id, student.is_active)}>
                {student.is_active ? (
                  <><UserX className="h-4 w-4 ml-2" />השבת משתמש</>
                ) : (
                  <><UserCheck className="h-4 w-4 ml-2" />הפעל משתמש</>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onClassChange(student.user_id, student.full_name || 'ללא שם', student.class_id)}>
                <span className="text-sm ml-2">🎓</span>שנה כיתה
              </DropdownMenuItem>
              {isDemoClass && student.group_number && student.class_id && onResetGroupAnswers && (
                <DropdownMenuItem onClick={() => onResetGroupAnswers(student.class_id!, className, student.group_number!)}>
                  <RotateCcw className="h-4 w-4 ml-2" />
                  איפוס שאלות הקבוצה
                </DropdownMenuItem>
              )}
              <DropdownMenuItem 
                onClick={() => onDelete(student.user_id, student.full_name || 'ללא שם')}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4 ml-2" />מחק משתמש
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Row 2: Username */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground w-14 shrink-0">שם משתמש:</span>
        <code className="bg-muted px-2 py-0.5 rounded font-mono truncate max-w-[180px]" dir="ltr">
          {student.username || '-'}
        </code>
      </div>

      {/* Row 3: Password */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground w-14 shrink-0">סיסמה:</span>
        <MobilePasswordDisplay password={student.initial_password} />
      </div>

      {/* Row 4: Group + Open Mode - as grid */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t">
        {/* Group Number */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground shrink-0">קבוצה:</span>
          <Input
            type="number"
            min={100}
            max={999}
            placeholder="מס׳"
            dir="ltr"
            value={student.group_number || ''}
            onChange={e => {
              const val = e.target.value;
              if (val === '') {
                onGroupChange(student.user_id, student.full_name || '', student.group_number, null);
              } else {
                const num = parseInt(val);
                if (num >= 100 && num <= 999) {
                  onGroupChange(student.user_id, student.full_name || '', student.group_number, num);
                }
              }
            }}
            className="w-16 h-7 text-xs text-center font-mono"
          />
        </div>
        
        {/* Open Mode */}
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground">מצב:</span>
          <Switch
            checked={student.is_open_mode}
            onCheckedChange={(checked) => onOpenModeChange(student.user_id, checked)}
            className="scale-75"
          />
          <Badge variant={student.is_open_mode ? 'secondary' : 'outline'} className="text-xs">
            {student.is_open_mode ? (
              <span className="flex items-center gap-0.5">
                <Unlock className="h-2.5 w-2.5" />
                פתוח
              </span>
            ) : 'רגיל'}
          </Badge>
        </div>
      </div>
    </div>
  );
}

// Mobile Teacher Card
interface MobileTeacherCardProps {
  teacher: {
    user_id: string;
    full_name: string | null;
    username: string | null;
    initial_password: string | null;
    role: AppRole;
    is_active: boolean;
  };
  assignedClasses: { id: string; name: string }[];
  permittedTopicsCount: number;
  isSelf: boolean;
  onToggleActive: (userId: string, currentActive: boolean) => void;
  onDelete: (userId: string, userName: string) => void;
  onOpenClassDropdown: () => void;
  onOpenTopicsDropdown: () => void;
  onOpenRoleDropdown: () => void;
  onResetPassword: (userId: string, userName: string) => void;
}

export function MobileTeacherCard({
  teacher,
  assignedClasses,
  permittedTopicsCount,
  isSelf,
  onToggleActive,
  onDelete,
  onOpenClassDropdown,
  onOpenTopicsDropdown,
  onOpenRoleDropdown,
  onResetPassword
}: MobileTeacherCardProps) {
  return (
    <div className={`bg-gradient-to-br from-card to-muted/20 border border-border/60 rounded-xl p-3.5 space-y-2.5 shadow-sm hover:shadow-md transition-all duration-200 ${!teacher.is_active ? 'opacity-50' : ''}`}>
      {/* Row 1: Name + Role + Actions */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="font-medium text-sm truncate">{teacher.full_name || 'ללא שם'}</span>
          <Badge variant={roleBadgeVariants[teacher.role]} className="text-xs shrink-0">
            {roleLabels[teacher.role]}
          </Badge>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Badge variant={teacher.is_active ? 'default' : 'secondary'} className="text-xs">
            {teacher.is_active ? 'פעיל' : 'מושבת'}
          </Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-card border shadow-lg z-50">
              <DropdownMenuItem onClick={() => onResetPassword(teacher.user_id, teacher.full_name || 'ללא שם')}>
                <Key className="h-4 w-4 ml-2" />
                שנה סיסמה
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenRoleDropdown} disabled={isSelf}>
                <Badge variant="outline" className="ml-2">תפקיד</Badge>
                שנה תפקיד
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenClassDropdown}>
                <span className="text-sm ml-2">🎓</span>
                נהל כיתות
              </DropdownMenuItem>
              {teacher.role === 'teacher' && (
                <DropdownMenuItem onClick={onOpenTopicsDropdown}>
                  <span className="text-sm ml-2">📚</span>
                  נהל הרשאות
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onToggleActive(teacher.user_id, teacher.is_active)} disabled={isSelf}>
                {teacher.is_active ? (
                  <><UserX className="h-4 w-4 ml-2" />השבת משתמש</>
                ) : (
                  <><UserCheck className="h-4 w-4 ml-2" />הפעל משתמש</>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(teacher.user_id, teacher.full_name || 'ללא שם')}
                disabled={isSelf}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4 ml-2" />מחק משתמש
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Row 2: Username */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground w-14 shrink-0">שם משתמש:</span>
        <code className="bg-muted px-2 py-0.5 rounded font-mono truncate max-w-[180px]" dir="ltr">
          {teacher.username || '-'}
        </code>
      </div>

      {/* Row 3: Password */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground w-14 shrink-0">סיסמה:</span>
        <MobilePasswordDisplay password={teacher.initial_password} />
      </div>

      {/* Row 4: Classes + Permissions - as grid */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground shrink-0">כיתות:</span>
          <Button variant="outline" size="sm" className="h-6 text-xs gap-1 px-2" onClick={onOpenClassDropdown}>
            <span dir="ltr">
              {assignedClasses.length === 0 ? 'ללא' : 
                assignedClasses.length === 1 ? assignedClasses[0].name : 
                `${assignedClasses.length} כיתות`}
            </span>
          </Button>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span className="text-muted-foreground">הרשאות:</span>
          {teacher.role === 'admin' ? (
            <Badge variant="default" className="text-xs">מלאות</Badge>
          ) : (
            <Button variant="outline" size="sm" className="h-6 text-xs gap-1 px-2" onClick={onOpenTopicsDropdown}>
              <span dir="ltr">{permittedTopicsCount === 0 ? 'ללא' : `${permittedTopicsCount} נושאים`}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
