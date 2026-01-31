import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { useUsers, useUpdateUserRole, useUpdateUserClass, useToggleUserActive, useAssignTeacherToClass, useTeacherClasses, useUpdateUserGroup, useDeleteUser, useDeleteClass, useUpdateUserOpenMode } from '@/hooks/useUsers';
import { useClasses } from '@/hooks/useTeacherSubmissions';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { CreateUserDialog } from '@/components/admin/CreateUserDialog';
import { CreateClassDialog } from '@/components/admin/CreateClassDialog';
import { ImportStudentsDialog } from '@/components/admin/ImportStudentsDialog';
import { ExportStudentsDialog } from '@/components/admin/ExportStudentsDialog';
import { MobileStudentCard, MobileTeacherCard } from '@/components/admin/MobileUserCard';
import { ArrowRight, Search, MoreHorizontal, UserCheck, UserX, Users, BookOpen, AlertTriangle, Trash2, Eye, EyeOff, Unlock, UserPlus, Upload, Download } from 'lucide-react';
import { LogoutConfirmDialog } from '@/components/shared/LogoutConfirmDialog';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useTeacherTopicsWithPermissions, useToggleTeacherTopicPermission } from '@/hooks/useTeacherTopicPermissions';
import { toast } from 'sonner';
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

// Password display component
function PasswordDisplay({
  password
}: {
  password: string | null;
}) {
  const [showPassword, setShowPassword] = useState(false);
  if (!password) {
    return <span className="text-muted-foreground">-</span>;
  }
  return <div className="flex items-center gap-2">
      <code className="text-sm bg-muted px-2 py-1 rounded" dir="ltr">
        {showPassword ? password : '••••••••'}
      </code>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowPassword(!showPassword)}>
        {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
      </Button>
    </div>;
}

// Teacher row component with class assignments
function TeacherRow({
  teacher,
  classes,
  profile,
  onRoleChange,
  onToggleActive,
  onClassToggle,
  onDeleteUser
}: {
  teacher: any;
  classes: any[];
  profile: any;
  onRoleChange: (userId: string, role: AppRole) => void;
  onToggleActive: (userId: string, isActive: boolean) => void;
  onClassToggle: (teacherId: string, classId: string, action: 'add' | 'remove') => void;
  onDeleteUser: (userId: string, userName: string) => void;
}) {
  const { data: topicsWithPermissions } = useTeacherTopicsWithPermissions(teacher.user_id);
  const toggleTopicPermission = useToggleTeacherTopicPermission();
  const { data: teacherClassIds } = useTeacherClasses(teacher.user_id);
  
  const permittedTopics = topicsWithPermissions?.filter(t => t.hasPermission) || [];
  const assignedClasses = classes?.filter(cls => teacherClassIds?.includes(cls.id)) || [];
  
  const handleTopicPermissionToggle = (topicId: string, hasPermission: boolean) => {
    toggleTopicPermission.mutate({
      teacherId: teacher.user_id,
      topicId,
      action: hasPermission ? 'remove' : 'add',
    });
  };
  
  return <TableRow className={`${!teacher.is_active ? 'opacity-50' : ''} hover:bg-primary/5 transition-colors`}>
      <TableCell className="font-medium">
        {teacher.full_name || 'ללא שם'}
      </TableCell>
      <TableCell className="text-muted-foreground">
        <code className="text-sm bg-muted px-2 py-1 rounded" dir="ltr">
          {teacher.username || '-'}
        </code>
      </TableCell>
      <TableCell>
        <PasswordDisplay password={teacher.initial_password} />
      </TableCell>
      <TableCell>
        <Select value={teacher.role} onValueChange={val => onRoleChange(teacher.user_id, val as AppRole)} disabled={teacher.user_id === profile?.user_id}>
          <SelectTrigger className="w-28 h-8">
            <Badge variant={roleBadgeVariants[teacher.role]}>
              {roleLabels[teacher.role]}
            </Badge>
          </SelectTrigger>
          <SelectContent className="bg-card border shadow-lg z-50">
            <SelectItem value="admin">מנהל</SelectItem>
            <SelectItem value="teacher">מורה</SelectItem>
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-8 gap-2 min-w-[120px] justify-between">
              <span className="truncate">
                {assignedClasses.length === 0 ? 'בחר כיתות' : assignedClasses.length === 1 ? assignedClasses[0].name : `${assignedClasses.length} כיתות`}
              </span>
              <MoreHorizontal className="h-4 w-4 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48 bg-card border shadow-lg z-50">
            {classes?.map(cls => {
            const isAssigned = teacherClassIds?.includes(cls.id);
            return <DropdownMenuItem key={cls.id} className="flex items-center gap-2 cursor-pointer" onClick={e => {
              e.preventDefault();
              onClassToggle(teacher.user_id, cls.id, isAssigned ? 'remove' : 'add');
            }}>
                  <Checkbox checked={isAssigned} className="pointer-events-none" />
                  <span>{cls.name}</span>
                </DropdownMenuItem>;
          })}
            {(!classes || classes.length === 0) && <DropdownMenuItem disabled>
                אין כיתות במערכת
              </DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
      <TableCell>
        {teacher.role === 'teacher' ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-8 gap-2 min-w-[120px] justify-between">
                <span className="truncate">
                  {permittedTopics.length === 0 
                    ? 'ללא הרשאות' 
                    : permittedTopics.length === 1 
                      ? permittedTopics[0].name 
                      : `${permittedTopics.length} נושאים`}
                </span>
                <MoreHorizontal className="h-4 w-4 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 bg-card border shadow-lg z-50">
              {topicsWithPermissions?.map(topic => (
                <DropdownMenuItem 
                  key={topic.id}
                  className="flex items-center gap-2 cursor-pointer" 
                  onClick={(e) => {
                    e.preventDefault();
                    handleTopicPermissionToggle(topic.id, topic.hasPermission);
                  }}
                >
                  <Checkbox checked={topic.hasPermission} className="pointer-events-none" />
                  <span>{topic.icon}</span>
                  <span>{topic.name}</span>
                </DropdownMenuItem>
              ))}
              {(!topicsWithPermissions || topicsWithPermissions.length === 0) && (
                <DropdownMenuItem disabled>
                  אין נושאים במערכת
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Badge variant="default" className="text-xs">הרשאות מלאות</Badge>
        )}
      </TableCell>
      <TableCell>
        <Badge variant={teacher.is_active ? 'default' : 'secondary'}>
          {teacher.is_active ? 'פעיל' : 'מושבת'}
        </Badge>
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-card border shadow-lg z-50">
            <DropdownMenuItem onClick={() => onToggleActive(teacher.user_id, teacher.is_active)} disabled={teacher.user_id === profile?.user_id}>
              {teacher.is_active ? <>
                  <UserX className="h-4 w-4 ml-2" />
                  השבת משתמש
                </> : <>
                  <UserCheck className="h-4 w-4 ml-2" />
                  הפעל משתמש
                </>}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDeleteUser(teacher.user_id, teacher.full_name || 'ללא שם')} disabled={teacher.user_id === profile?.user_id} className="text-destructive focus:text-destructive">
              <Trash2 className="h-4 w-4 ml-2" />
              מחק משתמש
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>;
}

// Mobile Teacher Card Wrapper - handles hooks properly
function MobileTeacherCardWrapper({
  teacher,
  classes,
  profile,
  onToggleActive,
  onDeleteUser,
  onOpenClassDialog,
  onOpenTopicsDialog,
  onOpenRoleDialog
}: {
  teacher: any;
  classes: any[];
  profile: any;
  onToggleActive: (userId: string, currentActive: boolean) => void;
  onDeleteUser: (userId: string, userName: string) => void;
  onOpenClassDialog: (teacherId: string, teacherName: string) => void;
  onOpenTopicsDialog: (teacherId: string, teacherName: string) => void;
  onOpenRoleDialog: (teacherId: string, teacherName: string, currentRole: AppRole) => void;
}) {
  const { data: topicsWithPermissions } = useTeacherTopicsWithPermissions(teacher.user_id);
  const { data: teacherClassIds } = useTeacherClasses(teacher.user_id);
  const assignedClasses = classes?.filter(cls => teacherClassIds?.includes(cls.id)) || [];
  const permittedTopics = topicsWithPermissions?.filter(t => t.hasPermission) || [];
  
  return (
    <MobileTeacherCard
      teacher={teacher}
      assignedClasses={assignedClasses}
      permittedTopicsCount={permittedTopics.length}
      isSelf={teacher.user_id === profile?.user_id}
      onToggleActive={onToggleActive}
      onDelete={onDeleteUser}
      onOpenClassDropdown={() => onOpenClassDialog(teacher.user_id, teacher.full_name || 'ללא שם')}
      onOpenTopicsDropdown={() => onOpenTopicsDialog(teacher.user_id, teacher.full_name || 'ללא שם')}
      onOpenRoleDropdown={() => onOpenRoleDialog(teacher.user_id, teacher.full_name || 'ללא שם', teacher.role)}
    />
  );
}
// Mobile Teacher Classes Dialog - needs hooks at component level
function MobileTeacherClassesDialog({
  open,
  onOpenChange,
  teacherId,
  teacherName,
  classes,
  onClassToggle
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacherId: string;
  teacherName: string;
  classes: any[];
  onClassToggle: (teacherId: string, classId: string, action: 'add' | 'remove') => void;
}) {
  const { data: teacherClassIds } = useTeacherClasses(teacherId);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ניהול כיתות - {teacherName}</DialogTitle>
          <DialogDescription>סמן את הכיתות שברצונך להקצות למורה</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-4 max-h-[50vh] overflow-y-auto">
          {classes?.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">אין כיתות במערכת</p>
          ) : (
            classes?.map(cls => {
              const isAssigned = teacherClassIds?.includes(cls.id);
              return (
                <div 
                  key={cls.id} 
                  className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/50"
                  onClick={() => onClassToggle(teacherId, cls.id, isAssigned ? 'remove' : 'add')}
                >
                  <Checkbox checked={isAssigned} className="pointer-events-none" />
                  <span className="flex-1">{cls.name}</span>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Mobile Teacher Topics Dialog - needs hooks at component level
function MobileTeacherTopicsDialog({
  open,
  onOpenChange,
  teacherId,
  teacherName
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacherId: string;
  teacherName: string;
}) {
  const { data: topicsWithPermissions } = useTeacherTopicsWithPermissions(teacherId);
  const toggleTopicPermission = useToggleTeacherTopicPermission();
  
  const handleTopicPermissionToggle = (topicId: string, hasPermission: boolean) => {
    toggleTopicPermission.mutate({
      teacherId,
      topicId,
      action: hasPermission ? 'remove' : 'add',
    });
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ניהול הרשאות - {teacherName}</DialogTitle>
          <DialogDescription>סמן את הנושאים שהמורה יכול לנהל</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-4 max-h-[50vh] overflow-y-auto">
          {!topicsWithPermissions || topicsWithPermissions.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">אין נושאים במערכת</p>
          ) : (
            topicsWithPermissions.map(topic => (
              <div 
                key={topic.id} 
                className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/50"
                onClick={() => handleTopicPermissionToggle(topic.id, topic.hasPermission)}
              >
                <Checkbox checked={topic.hasPermission} className="pointer-events-none" />
                <span>{topic.icon}</span>
                <span className="flex-1">{topic.name}</span>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function UserManagementPage() {
  const {
    profile,
    signOut
  } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  // State for group change confirmation
  const [groupChangeDialog, setGroupChangeDialog] = useState<{
    open: boolean;
    userId: string;
    studentName: string;
    currentGroup: number | null;
    newGroup: number | null;
  }>({
    open: false,
    userId: '',
    studentName: '',
    currentGroup: null,
    newGroup: null
  });
  const {
    data: users,
    isLoading
  } = useUsers();
  const {
    data: classes
  } = useClasses();
  const updateRole = useUpdateUserRole();
  const updateClass = useUpdateUserClass();
  const toggleActive = useToggleUserActive();
  const assignTeacher = useAssignTeacherToClass();
  const updateGroup = useUpdateUserGroup();
  const updateOpenMode = useUpdateUserOpenMode();
  const deleteUser = useDeleteUser();
  const deleteClass = useDeleteClass();

  // State for delete confirmation dialogs
  const [deleteUserDialog, setDeleteUserDialog] = useState<{
    open: boolean;
    userId: string;
    userName: string;
  }>({
    open: false,
    userId: '',
    userName: ''
  });
  const [deleteClassDialog, setDeleteClassDialog] = useState<{
    open: boolean;
    classId: string;
    className: string;
  }>({
    open: false,
    classId: '',
    className: ''
  });
  
  // State for class change dialog
  const [classChangeDialog, setClassChangeDialog] = useState<{
    open: boolean;
    userId: string;
    studentName: string;
    currentClassId: string | null;
  }>({
    open: false,
    userId: '',
    studentName: '',
    currentClassId: null
  });
  
  // State for mobile teacher dialogs
  const [mobileTeacherDialog, setMobileTeacherDialog] = useState<{
    open: boolean;
    type: 'classes' | 'topics' | 'role' | null;
    teacherId: string;
    teacherName: string;
    currentRole?: AppRole;
  }>({
    open: false,
    type: null,
    teacherId: '',
    teacherName: '',
    currentRole: undefined
  });
  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', {
      replace: true
    });
  };
  const handleRoleChange = (userId: string, newRole: AppRole) => {
    updateRole.mutate({
      userId,
      newRole
    });
  };
  const handleClassChange = (userId: string, classId: string) => {
    updateClass.mutate({
      userId,
      classId: classId === 'none' ? null : classId
    });
  };
  const handleToggleActive = (userId: string, currentActive: boolean) => {
    toggleActive.mutate({
      userId,
      isActive: !currentActive
    });
  };
  const handleTeacherClassToggle = (teacherId: string, classId: string, action: 'add' | 'remove') => {
    assignTeacher.mutate({
      teacherId,
      classId,
      action
    });
  };

  // Show confirmation dialog before changing group
  const handleGroupChangeRequest = (userId: string, studentName: string, currentGroup: number | null, newGroup: number | null) => {
    // If removing from group (setting to null), just do it without confirmation
    if (newGroup === null) {
      updateGroup.mutate({
        userId,
        groupNumber: null
      });
      return;
    }

    // If student already has a group, show confirmation
    if (currentGroup !== null && currentGroup !== newGroup) {
      setGroupChangeDialog({
        open: true,
        userId,
        studentName: studentName || 'ללא שם',
        currentGroup,
        newGroup
      });
    } else {
      // First time assignment, no confirmation needed
      updateGroup.mutate({
        userId,
        groupNumber: newGroup
      });
    }
  };
  const confirmGroupChange = () => {
    updateGroup.mutate({
      userId: groupChangeDialog.userId,
      groupNumber: groupChangeDialog.newGroup
    });
    setGroupChangeDialog({
      open: false,
      userId: '',
      studentName: '',
      currentGroup: null,
      newGroup: null
    });
  };

  // Filter students by class
  const getStudentsByClass = (classId: string) => {
    return users?.filter(u => u.role === 'student' && u.class_id === classId && (!searchQuery || u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())));
  };

  // Get students without class
  const getStudentsWithoutClass = () => {
    return users?.filter(u => 
      u.role === 'student' && 
      !u.class_id && 
      (!searchQuery || u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  // Get teachers/admins
  const teachersAndAdmins = users?.filter(u => (u.role === 'teacher' || u.role === 'admin') && (!searchQuery || u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())));

  // Stats
  const totalStudents = users?.filter(u => u.role === 'student').length || 0;
  const studentsWithoutClass = users?.filter(u => u.role === 'student' && !u.class_id).length || 0;
  const totalTeachers = users?.filter(u => u.role === 'teacher').length || 0;
  const totalAdmins = users?.filter(u => u.role === 'admin').length || 0;
  return <div className="min-h-screen bg-gradient-to-b from-background to-muted/20" dir="rtl">
      <header className="sticky top-0 z-50 w-full border-b bg-gradient-to-l from-primary/5 via-background/98 to-background backdrop-blur-sm shadow-sm">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-3 sm:px-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')} className="shrink-0 h-8 w-8 sm:h-10 sm:w-10 hover:bg-primary/10 transition-colors">
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 shadow-sm">
              <span className="text-xl sm:text-2xl">🎓</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text truncate">ניהול משתמשים</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">צפייה ועריכת משתמשים במערכת</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Badge className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-xs hidden sm:inline-flex shadow-sm px-3 py-1">
              👑 מנהל
            </Badge>
            <LogoutConfirmDialog 
              variant="icon" 
              className="h-8 w-8 sm:h-10 sm:w-10 hover:bg-destructive/10" 
            />
          </div>
        </div>
      </header>

      <main className="container px-3 sm:px-4 py-4 sm:py-8" dir="rtl">
        {/* Stats - Enhanced with gradients and hover effects */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-8">
          <div className="group bg-gradient-to-br from-card via-card to-primary/5 border border-primary/10 rounded-xl p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:shadow-lg hover:shadow-primary/5 hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 shadow-sm group-hover:shadow-md transition-shadow">
              <Users className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-3xl font-bold text-foreground">{users?.length || 0}</p>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate">סה״כ משתמשים</p>
            </div>
          </div>
          <div className="group bg-gradient-to-br from-card via-card to-blue-500/5 border border-blue-500/10 rounded-xl p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:shadow-lg hover:shadow-blue-500/5 hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/5 flex items-center justify-center shrink-0 shadow-sm group-hover:shadow-md transition-shadow">
              <span className="text-lg sm:text-2xl">🎓</span>
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-3xl font-bold text-foreground">{totalStudents}</p>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate">תלמידים</p>
            </div>
          </div>
          <div className="group bg-gradient-to-br from-card via-card to-amber-500/5 border border-amber-500/10 rounded-xl p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:shadow-lg hover:shadow-amber-500/5 hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 flex items-center justify-center shrink-0 shadow-sm group-hover:shadow-md transition-shadow">
              <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-3xl font-bold text-foreground">{totalTeachers}</p>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate">מורים</p>
            </div>
          </div>
          <div className="group bg-gradient-to-br from-card via-card to-emerald-500/5 border border-emerald-500/10 rounded-xl p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:shadow-lg hover:shadow-emerald-500/5 hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 flex items-center justify-center shrink-0 shadow-sm group-hover:shadow-md transition-shadow">
              <UserCheck className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-3xl font-bold text-foreground">{totalAdmins}</p>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate">מנהלים</p>
            </div>
          </div>
        </div>

        {/* Search and Actions - Enhanced with card container */}
        <div className="mb-5 sm:mb-8 bg-card/50 border rounded-xl p-3 sm:p-4 flex flex-col gap-3 shadow-sm">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="חיפוש לפי שם..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              className="pr-10 h-10 sm:h-11 bg-background border-muted-foreground/20 focus:border-primary/50 transition-colors" 
            />
          </div>
          <TooltipProvider>
            <div className="flex flex-wrap gap-2 justify-start">
              {/* Mobile: Icon only, Desktop: Full text */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="sm:hidden">
                    <ImportStudentsDialog existingClasses={classes || []} />
                  </span>
                </TooltipTrigger>
                <TooltipContent>ייבוא תלמידים</TooltipContent>
              </Tooltip>
              <span className="hidden sm:inline-flex">
                <ImportStudentsDialog existingClasses={classes || []} />
              </span>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="sm:hidden">
                    <ExportStudentsDialog classes={classes || []} />
                  </span>
                </TooltipTrigger>
                <TooltipContent>ייצוא תלמידים</TooltipContent>
              </Tooltip>
              <span className="hidden sm:inline-flex">
                <ExportStudentsDialog classes={classes || []} />
              </span>
              
              <CreateUserDialog classes={classes || []} />
              <CreateClassDialog />
            </div>
          </TooltipProvider>
        </div>

        <Tabs defaultValue={classes?.[0]?.id || "teachers"} className="space-y-4 sm:space-y-6 items-end justify-start flex flex-col w-full">
          <ScrollArea className="w-full">
            <TabsList className="flex h-auto gap-1.5 w-max bg-muted/60 p-1.5 rounded-xl shadow-sm">
              {classes?.map(cls => <TabsTrigger key={cls.id} value={cls.id} className="gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-2 whitespace-nowrap rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-md data-[state=active]:text-foreground transition-all duration-200">
                  <span className="text-xs sm:text-sm">🎓</span>
                  <span className="truncate max-w-[50px] sm:max-w-none font-medium">{cls.name}</span>
                  <Badge variant="secondary" className="mr-1 text-xs bg-background/80">
                    {getStudentsByClass(cls.id)?.length || 0}
                  </Badge>
                </TabsTrigger>)}
              {studentsWithoutClass > 0 && (
                <TabsTrigger value="no-class" className="gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-2 whitespace-nowrap rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-md data-[state=active]:text-foreground transition-all duration-200">
                  <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-500" />
                  <span className="font-medium">ללא כיתה</span>
                  <Badge variant="secondary" className="mr-1 text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                    {studentsWithoutClass}
                  </Badge>
                </TabsTrigger>
              )}
              <TabsTrigger value="teachers" className="gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-2 whitespace-nowrap rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-md data-[state=active]:text-foreground transition-all duration-200">
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline font-medium">מורים ומנהלים</span>
                <span className="sm:hidden font-medium">מורים</span>
              </TabsTrigger>
            </TabsList>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>

          {/* Teachers Tab */}
          <TabsContent value="teachers" className="space-y-4 sm:space-y-6 w-full">
            {/* Mobile Cards View */}
            <div className="sm:hidden space-y-3">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">טוען...</div>
              ) : teachersAndAdmins?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">לא נמצאו מורים או מנהלים</div>
              ) : (
                teachersAndAdmins?.map(teacher => (
                  <MobileTeacherCardWrapper
                    key={teacher.id}
                    teacher={teacher}
                    classes={classes || []}
                    profile={profile}
                    onToggleActive={handleToggleActive}
                    onDeleteUser={(userId, userName) => setDeleteUserDialog({ open: true, userId, userName })}
                    onOpenClassDialog={(teacherId, teacherName) => setMobileTeacherDialog({
                      open: true, type: 'classes', teacherId, teacherName
                    })}
                    onOpenTopicsDialog={(teacherId, teacherName) => setMobileTeacherDialog({
                      open: true, type: 'topics', teacherId, teacherName
                    })}
                    onOpenRoleDialog={(teacherId, teacherName, currentRole) => setMobileTeacherDialog({
                      open: true, type: 'role', teacherId, teacherName, currentRole
                    })}
                  />
                ))
              )}
            </div>
            
            {/* Desktop Table View - Enhanced */}
            <div className="hidden sm:block border rounded-xl bg-card overflow-hidden shadow-sm">
              <Table dir="rtl">
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-muted/80 via-muted/60 to-muted/40 border-b-2 border-border/50">
                    <TableHead className="text-right font-semibold text-foreground/90">שם</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">שם משתמש</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">סיסמה</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">תפקיד</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">כיתות מוקצות</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">הרשאות</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">סטטוס</TableHead>
                    <TableHead className="text-right w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        טוען...
                      </TableCell>
                    </TableRow> : teachersAndAdmins?.length === 0 ? <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        לא נמצאו מורים או מנהלים
                      </TableCell>
                    </TableRow> : teachersAndAdmins?.map((teacher, idx) => <TeacherRow key={teacher.id} teacher={teacher} classes={classes || []} profile={profile} onRoleChange={handleRoleChange} onToggleActive={handleToggleActive} onClassToggle={handleTeacherClassToggle} onDeleteUser={(userId, userName) => setDeleteUserDialog({
                  open: true,
                  userId,
                  userName
                })} />)}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Class Tabs - Now rendered first */}
          {classes?.map(cls => <TabsContent key={cls.id} value={cls.id} className="space-y-4 sm:space-y-6 w-full">
              <div className="flex justify-end mb-2">
                <Button variant="outline" size="sm" className="text-destructive hover:text-destructive gap-2" onClick={() => setDeleteClassDialog({
              open: true,
              classId: cls.id,
              className: cls.name
            })}>
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">מחק כיתה</span>
                </Button>
              </div>
              
              {/* Mobile Cards View */}
              <div className="sm:hidden space-y-3">
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">טוען...</div>
                ) : getStudentsByClass(cls.id)?.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">אין תלמידים בכיתה זו</div>
                ) : (
                  getStudentsByClass(cls.id)?.map(student => (
                    <MobileStudentCard
                      key={student.id}
                      student={student}
                      onToggleActive={handleToggleActive}
                      onGroupChange={handleGroupChangeRequest}
                      onOpenModeChange={(userId, isOpenMode) => updateOpenMode.mutate({ userId, isOpenMode })}
                      onClassChange={(userId, studentName, currentClassId) => setClassChangeDialog({ open: true, userId, studentName, currentClassId })}
                      onDelete={(userId, userName) => setDeleteUserDialog({ open: true, userId, userName })}
                    />
                  ))
                )}
              </div>
              
              {/* Desktop Table View - Enhanced */}
              <div className="hidden sm:block border rounded-xl bg-card overflow-hidden shadow-sm">
              <Table dir="rtl">
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-muted/80 via-muted/60 to-muted/40 border-b-2 border-border/50">
                      <TableHead className="text-right font-semibold text-foreground/90">שם</TableHead>
                      <TableHead className="text-right font-semibold text-foreground/90">שם משתמש</TableHead>
                      <TableHead className="text-right font-semibold text-foreground/90">סיסמה</TableHead>
                      <TableHead className="text-right font-semibold text-foreground/90">קבוצה</TableHead>
                      <TableHead className="text-right font-semibold text-foreground/90">מצב</TableHead>
                      <TableHead className="text-right font-semibold text-foreground/90">סטטוס</TableHead>
                      <TableHead className="text-right w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          טוען...
                        </TableCell>
                      </TableRow> : getStudentsByClass(cls.id)?.length === 0 ? <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          אין תלמידים בכיתה זו
                        </TableCell>
                      </TableRow> : getStudentsByClass(cls.id)?.map(student => <TableRow key={student.id} className={!student.is_active ? 'opacity-50' : ''}>
                          <TableCell className="font-medium">
                            {student.full_name || 'ללא שם'}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            <code className="text-sm bg-muted px-2 py-1 rounded" dir="ltr">
                              {student.username || '-'}
                            </code>
                          </TableCell>
                          <TableCell>
                            <PasswordDisplay password={student.initial_password} />
                          </TableCell>
                          <TableCell>
                            <Input type="number" min={100} max={999} placeholder="מס׳ קבוצה" value={student.group_number || ''} onChange={e => {
                      const val = e.target.value;
                      if (val === '') {
                        handleGroupChangeRequest(student.user_id, student.full_name, student.group_number, null);
                      } else {
                        const num = parseInt(val);
                        if (num >= 100 && num <= 999) {
                          handleGroupChangeRequest(student.user_id, student.full_name, student.group_number, num);
                        }
                      }
                    }} className="w-24 h-8 text-center" />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={student.is_open_mode}
                                onCheckedChange={(checked) => updateOpenMode.mutate({ userId: student.user_id, isOpenMode: checked })}
                              />
                              <Badge variant={student.is_open_mode ? 'secondary' : 'outline'} className="text-xs">
                                {student.is_open_mode ? (
                                  <span className="flex items-center gap-1">
                                    <Unlock className="h-3 w-3" />
                                    פתוח
                                  </span>
                                ) : 'רגיל'}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={student.is_active ? 'default' : 'secondary'}>
                              {student.is_active ? 'פעיל' : 'מושבת'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleToggleActive(student.user_id, student.is_active)}>
                                  {student.is_active ? <>
                                      <UserX className="h-4 w-4 ml-2" />
                                      השבת משתמש
                                    </> : <>
                                      <UserCheck className="h-4 w-4 ml-2" />
                                      הפעל משתמש
                                    </>}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setClassChangeDialog({
                          open: true,
                          userId: student.user_id,
                          studentName: student.full_name || 'ללא שם',
                          currentClassId: student.class_id
                        })}>
                                  <span className="text-sm ml-2">🎓</span>
                                  שנה כיתה
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setDeleteUserDialog({
                          open: true,
                          userId: student.user_id,
                          userName: student.full_name || 'ללא שם'
                        })} className="text-destructive focus:text-destructive">
                                  <Trash2 className="h-4 w-4 ml-2" />
                                  מחק משתמש
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>)}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>)}

          {/* No Class Tab - Students without assigned class */}
          <TabsContent value="no-class" className="space-y-4 sm:space-y-6 w-full">
            {/* Mobile Cards View */}
            <div className="sm:hidden space-y-3">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">טוען...</div>
              ) : getStudentsWithoutClass()?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">אין תלמידים ללא כיתה</div>
              ) : (
                getStudentsWithoutClass()?.map(student => (
                  <MobileStudentCard
                    key={student.id}
                    student={student}
                    onToggleActive={handleToggleActive}
                    onGroupChange={handleGroupChangeRequest}
                    onOpenModeChange={(userId, isOpenMode) => updateOpenMode.mutate({ userId, isOpenMode })}
                    onClassChange={(userId, studentName, currentClassId) => setClassChangeDialog({ open: true, userId, studentName, currentClassId })}
                    onDelete={(userId, userName) => setDeleteUserDialog({ open: true, userId, userName })}
                  />
                ))
              )}
            </div>
            
            {/* Desktop Table View */}
            <div className="hidden sm:block border rounded-xl bg-card overflow-hidden shadow-sm">
              <Table dir="rtl">
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-amber-500/10 via-muted/60 to-muted/40 border-b-2 border-border/50">
                    <TableHead className="text-right font-semibold text-foreground/90">שם</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">שם משתמש</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">סיסמה</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">קבוצה</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">מצב</TableHead>
                    <TableHead className="text-right font-semibold text-foreground/90">סטטוס</TableHead>
                    <TableHead className="text-right w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        טוען...
                      </TableCell>
                    </TableRow>
                  ) : getStudentsWithoutClass()?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        אין תלמידים ללא כיתה
                      </TableCell>
                    </TableRow>
                  ) : (
                    getStudentsWithoutClass()?.map(student => (
                      <TableRow key={student.id} className={!student.is_active ? 'opacity-50' : ''}>
                        <TableCell className="font-medium">
                          {student.full_name || 'ללא שם'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <code className="text-sm bg-muted px-2 py-1 rounded" dir="ltr">
                            {student.username || '-'}
                          </code>
                        </TableCell>
                        <TableCell>
                          <PasswordDisplay password={student.initial_password} />
                        </TableCell>
                        <TableCell>
                          <Input 
                            type="number" 
                            min={100} 
                            max={999} 
                            placeholder="מס׳ קבוצה" 
                            value={student.group_number || ''} 
                            onChange={e => {
                              const val = e.target.value;
                              if (val === '') {
                                handleGroupChangeRequest(student.user_id, student.full_name, student.group_number, null);
                              } else {
                                const num = parseInt(val);
                                if (num >= 100 && num <= 999) {
                                  handleGroupChangeRequest(student.user_id, student.full_name, student.group_number, num);
                                }
                              }
                            }} 
                            className="w-24 h-8 text-center" 
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={student.is_open_mode}
                              onCheckedChange={(checked) => updateOpenMode.mutate({ userId: student.user_id, isOpenMode: checked })}
                            />
                            <Badge variant={student.is_open_mode ? 'secondary' : 'outline'} className="text-xs">
                              {student.is_open_mode ? (
                                <span className="flex items-center gap-1">
                                  <Unlock className="h-3 w-3" />
                                  פתוח
                                </span>
                              ) : 'רגיל'}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={student.is_active ? 'default' : 'secondary'}>
                            {student.is_active ? 'פעיל' : 'מושבת'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleToggleActive(student.user_id, student.is_active)}>
                                {student.is_active ? (
                                  <>
                                    <UserX className="h-4 w-4 ml-2" />
                                    השבת משתמש
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-4 w-4 ml-2" />
                                    הפעל משתמש
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setClassChangeDialog({
                                open: true,
                                userId: student.user_id,
                                studentName: student.full_name || 'ללא שם',
                                currentClassId: student.class_id
                              })}>
                                <span className="text-sm ml-2">🎓</span>
                                שייך לכיתה
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => setDeleteUserDialog({
                                  open: true,
                                  userId: student.user_id,
                                  userName: student.full_name || 'ללא שם'
                                })} 
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="h-4 w-4 ml-2" />
                                מחק משתמש
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

        </Tabs>

        {/* Group Change Confirmation Dialog */}
        <AlertDialog open={groupChangeDialog.open} onOpenChange={open => !open && setGroupChangeDialog({
        ...groupChangeDialog,
        open: false
      })}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                שינוי קבוצה - פעולה קריטית
              </AlertDialogTitle>
              <AlertDialogDescription className="text-right space-y-2">
                <p>
                  אתה עומד לשנות את מספר הקבוצה של <strong>{groupChangeDialog.studentName}</strong>
                </p>
                <p>
                  מקבוצה <strong>{groupChangeDialog.currentGroup}</strong> לקבוצה <strong>{groupChangeDialog.newGroup}</strong>
                </p>
                <p className="text-muted-foreground font-medium mt-4">
                  ⚠️ שים לב: כל חברי הקבוצה רואים את אותה התקדמות ותשובות. שינוי קבוצה יגרום לתלמיד לראות את התקדמות הקבוצה החדשה במקום הקודמת.
                </p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse gap-2">
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={confirmGroupChange} className="bg-destructive hover:bg-destructive/90">
                אני מבין, שנה קבוצה
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete User Confirmation Dialog */}
        <AlertDialog open={deleteUserDialog.open} onOpenChange={open => !open && setDeleteUserDialog({
        ...deleteUserDialog,
        open: false
      })}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <Trash2 className="h-5 w-5 text-destructive" />
                מחיקת משתמש
              </AlertDialogTitle>
              <AlertDialogDescription className="text-right space-y-2">
                <p>
                  האם אתה בטוח שברצונך למחוק את המשתמש <strong>{deleteUserDialog.userName}</strong>?
                </p>
                <p className="text-destructive font-medium">
                  ⚠️ פעולה זו אינה ניתנת לביטול! כל הנתונים של המשתמש יימחקו לצמיתות.
                </p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse gap-2">
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={() => {
              deleteUser.mutate(deleteUserDialog.userId);
              setDeleteUserDialog({
                open: false,
                userId: '',
                userName: ''
              });
            }} className="bg-destructive hover:bg-destructive/90">
                מחק משתמש
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Class Confirmation Dialog */}
        <AlertDialog open={deleteClassDialog.open} onOpenChange={open => !open && setDeleteClassDialog({
        ...deleteClassDialog,
        open: false
      })}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <Trash2 className="h-5 w-5 text-destructive" />
                מחיקת כיתה
              </AlertDialogTitle>
              <AlertDialogDescription className="text-right space-y-2">
                <p>
                  האם אתה בטוח שברצונך למחוק את הכיתה <strong>{deleteClassDialog.className}</strong>?
                </p>
                <p className="text-muted-foreground">
                  שים לב: ניתן למחוק רק כיתות ללא תלמידים.
                </p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse gap-2">
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={() => {
              deleteClass.mutate(deleteClassDialog.classId);
              setDeleteClassDialog({
                open: false,
                classId: '',
                className: ''
              });
            }} className="bg-destructive hover:bg-destructive/90">
                מחק כיתה
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Class Change Dialog */}
        <Dialog open={classChangeDialog.open} onOpenChange={(open) => 
          !open && setClassChangeDialog({ ...classChangeDialog, open: false })
        }>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>שינוי כיתה</DialogTitle>
              <DialogDescription>
                בחר כיתה חדשה עבור {classChangeDialog.studentName}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Select
                value={classChangeDialog.currentClassId || 'none'}
                onValueChange={(val) => {
                  handleClassChange(classChangeDialog.userId, val);
                  setClassChangeDialog({ ...classChangeDialog, open: false });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="בחר כיתה" />
                </SelectTrigger>
                <SelectContent className="bg-card border shadow-lg z-50">
                  <SelectItem value="none">ללא כיתה</SelectItem>
                  {classes?.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </DialogContent>
        </Dialog>

        {/* Mobile Teacher Classes Dialog */}
        <MobileTeacherClassesDialog 
          open={mobileTeacherDialog.open && mobileTeacherDialog.type === 'classes'}
          onOpenChange={(open) => !open && setMobileTeacherDialog({ ...mobileTeacherDialog, open: false })}
          teacherId={mobileTeacherDialog.teacherId}
          teacherName={mobileTeacherDialog.teacherName}
          classes={classes || []}
          onClassToggle={handleTeacherClassToggle}
        />

        {/* Mobile Teacher Topics Dialog */}
        <MobileTeacherTopicsDialog 
          open={mobileTeacherDialog.open && mobileTeacherDialog.type === 'topics'}
          onOpenChange={(open) => !open && setMobileTeacherDialog({ ...mobileTeacherDialog, open: false })}
          teacherId={mobileTeacherDialog.teacherId}
          teacherName={mobileTeacherDialog.teacherName}
        />

        {/* Mobile Teacher Role Dialog */}
        <Dialog 
          open={mobileTeacherDialog.open && mobileTeacherDialog.type === 'role'} 
          onOpenChange={(open) => !open && setMobileTeacherDialog({ ...mobileTeacherDialog, open: false })}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>שינוי תפקיד - {mobileTeacherDialog.teacherName}</DialogTitle>
              <DialogDescription>בחר תפקיד חדש</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-4">
              <Button 
                variant={mobileTeacherDialog.currentRole === 'admin' ? 'default' : 'outline'}
                className="w-full justify-start gap-2"
                onClick={() => {
                  handleRoleChange(mobileTeacherDialog.teacherId, 'admin');
                  setMobileTeacherDialog({ ...mobileTeacherDialog, open: false });
                }}
              >
                <Badge variant="default">מנהל</Badge>
                הרשאות מלאות לכל המערכת
              </Button>
              <Button 
                variant={mobileTeacherDialog.currentRole === 'teacher' ? 'default' : 'outline'}
                className="w-full justify-start gap-2"
                onClick={() => {
                  handleRoleChange(mobileTeacherDialog.teacherId, 'teacher');
                  setMobileTeacherDialog({ ...mobileTeacherDialog, open: false });
                }}
              >
                <Badge variant="secondary">מורה</Badge>
                הרשאות לפי כיתות ונושאים
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>;
}