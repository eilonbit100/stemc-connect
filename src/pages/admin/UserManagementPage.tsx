import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { useUsers, useUpdateUserRole, useUpdateUserClass, useToggleUserActive } from '@/hooks/useUsers';
import { useClasses } from '@/hooks/useTeacherSubmissions';
import { useInvitationCodes, useCreateInvitationCode, useDeactivateInvitationCode } from '@/hooks/useInvitationCodes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  GraduationCap, 
  LogOut, 
  ArrowRight, 
  Search, 
  MoreHorizontal,
  UserCheck,
  UserX,
  Users,
  KeyRound,
  Plus,
  Copy,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

const roleLabels: Record<AppRole, string> = {
  admin: 'מנהל',
  teacher: 'מורה',
  student: 'תלמיד',
};

const roleBadgeVariants: Record<AppRole, 'default' | 'secondary' | 'outline'> = {
  admin: 'default',
  teacher: 'secondary',
  student: 'outline',
};

export default function UserManagementPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<AppRole | 'all'>('all');
  const [newCodeRole, setNewCodeRole] = useState<'teacher' | 'admin'>('teacher');
  const [isCreateCodeDialogOpen, setIsCreateCodeDialogOpen] = useState(false);

  const { data: users, isLoading } = useUsers();
  const { data: classes } = useClasses();
  const { data: invitationCodes, isLoading: codesLoading } = useInvitationCodes();
  const updateRole = useUpdateUserRole();
  const updateClass = useUpdateUserClass();
  const toggleActive = useToggleUserActive();
  const createCode = useCreateInvitationCode();
  const deactivateCode = useDeactivateInvitationCode();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  const filteredUsers = users?.filter(user => {
    const matchesSearch = !searchQuery || 
      user.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleRoleChange = (userId: string, newRole: AppRole) => {
    updateRole.mutate({ userId, newRole });
  };

  const handleClassChange = (userId: string, classId: string) => {
    updateClass.mutate({ userId, classId: classId === 'none' ? null : classId });
  };

  const handleToggleActive = (userId: string, currentActive: boolean) => {
    toggleActive.mutate({ userId, isActive: !currentActive });
  };

  const handleCreateCode = () => {
    createCode.mutate(
      { role: newCodeRole, expiresInDays: 7 },
      {
        onSuccess: () => {
          setIsCreateCodeDialogOpen(false);
        },
      }
    );
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('הקוד הועתק!');
  };

  const activeInvitationCodes = invitationCodes?.filter(c => c.is_active && !c.used_by) || [];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
              className="shrink-0"
            >
              <ArrowRight className="h-5 w-5" />
            </Button>
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gradient">ניהול משתמשים</h1>
              <p className="text-xs text-muted-foreground">צפייה ועריכת משתמשים</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Badge className="bg-accent text-accent-foreground">מנהל</Badge>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline mr-2">התנתק</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container px-4 py-8">
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList>
            <TabsTrigger value="users" className="gap-2">
              <Users className="h-4 w-4" />
              משתמשים
            </TabsTrigger>
            <TabsTrigger value="invitations" className="gap-2">
              <KeyRound className="h-4 w-4" />
              קודי הזמנה
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="חיפוש לפי שם..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-10"
                />
              </div>
              <Select value={roleFilter} onValueChange={(val) => setRoleFilter(val as AppRole | 'all')}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="סנן לפי תפקיד" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">כל התפקידים</SelectItem>
                  <SelectItem value="admin">מנהלים</SelectItem>
                  <SelectItem value="teacher">מורים</SelectItem>
                  <SelectItem value="student">תלמידים</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{users?.length || 0}</p>
                  <p className="text-sm text-muted-foreground">סה״כ משתמשים</p>
                </div>
              </div>
              <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                  <UserCheck className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{users?.filter(u => u.is_active).length || 0}</p>
                  <p className="text-sm text-muted-foreground">משתמשים פעילים</p>
                </div>
              </div>
              <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                  <UserX className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{users?.filter(u => !u.is_active).length || 0}</p>
                  <p className="text-sm text-muted-foreground">משתמשים מושבתים</p>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="border rounded-lg bg-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">שם</TableHead>
                    <TableHead className="text-right">תפקיד</TableHead>
                    <TableHead className="text-right">כיתה</TableHead>
                    <TableHead className="text-right">סטטוס</TableHead>
                    <TableHead className="text-right w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        טוען...
                      </TableCell>
                    </TableRow>
                  ) : filteredUsers?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        לא נמצאו משתמשים
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers?.map((user) => (
                      <TableRow key={user.id} className={!user.is_active ? 'opacity-50' : ''}>
                        <TableCell className="font-medium">
                          {user.full_name || 'ללא שם'}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={user.role}
                            onValueChange={(val) => handleRoleChange(user.user_id, val as AppRole)}
                            disabled={user.user_id === profile?.user_id}
                          >
                            <SelectTrigger className="w-28 h-8">
                              <Badge variant={roleBadgeVariants[user.role]}>
                                {roleLabels[user.role]}
                              </Badge>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">מנהל</SelectItem>
                              <SelectItem value="teacher">מורה</SelectItem>
                              <SelectItem value="student">תלמיד</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          {user.role === 'student' ? (
                            <Select
                              value={user.class_id || 'none'}
                              onValueChange={(val) => handleClassChange(user.user_id, val)}
                            >
                              <SelectTrigger className="w-32 h-8">
                                <SelectValue placeholder="בחר כיתה" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">ללא כיתה</SelectItem>
                                {classes?.map((cls) => (
                                  <SelectItem key={cls.id} value={cls.id}>
                                    {cls.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-muted-foreground text-sm">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.is_active ? 'default' : 'secondary'}>
                            {user.is_active ? 'פעיל' : 'מושבת'}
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
                              <DropdownMenuItem
                                onClick={() => handleToggleActive(user.user_id, user.is_active)}
                                disabled={user.user_id === profile?.user_id}
                              >
                                {user.is_active ? (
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

          <TabsContent value="invitations" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">קודי הזמנה</h2>
                <p className="text-sm text-muted-foreground">צור קודים להזמנת מורים ומנהלים</p>
              </div>
              <Dialog open={isCreateCodeDialogOpen} onOpenChange={setIsCreateCodeDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 ml-2" />
                    צור קוד חדש
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>יצירת קוד הזמנה</DialogTitle>
                    <DialogDescription>
                      הקוד יהיה תקף ל-7 ימים ויאפשר למשתמש להירשם עם התפקיד שתבחר
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">תפקיד</label>
                      <Select value={newCodeRole} onValueChange={(val) => setNewCodeRole(val as 'teacher' | 'admin')}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="teacher">מורה</SelectItem>
                          <SelectItem value="admin">מנהל</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button onClick={handleCreateCode} className="w-full" disabled={createCode.isPending}>
                      {createCode.isPending ? 'יוצר...' : 'צור קוד'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Active Codes */}
            <div className="border rounded-lg bg-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">קוד</TableHead>
                    <TableHead className="text-right">תפקיד</TableHead>
                    <TableHead className="text-right">תאריך יצירה</TableHead>
                    <TableHead className="text-right">תוקף</TableHead>
                    <TableHead className="text-right w-24">פעולות</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {codesLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        טוען...
                      </TableCell>
                    </TableRow>
                  ) : activeInvitationCodes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        אין קודי הזמנה פעילים
                      </TableCell>
                    </TableRow>
                  ) : (
                    activeInvitationCodes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell>
                          <code className="font-mono text-lg font-bold bg-muted px-2 py-1 rounded">
                            {code.code}
                          </code>
                        </TableCell>
                        <TableCell>
                          <Badge variant={code.role === 'admin' ? 'default' : 'secondary'}>
                            {roleLabels[code.role]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(code.created_at).toLocaleDateString('he-IL')}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {code.expires_at
                            ? new Date(code.expires_at).toLocaleDateString('he-IL')
                            : 'ללא הגבלה'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleCopyCode(code.code)}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => deactivateCode.mutate(code.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Used Codes */}
            {invitationCodes && invitationCodes.filter(c => c.used_by).length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-muted-foreground">קודים שנוצלו</h3>
                <div className="border rounded-lg bg-card/50 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">קוד</TableHead>
                        <TableHead className="text-right">תפקיד</TableHead>
                        <TableHead className="text-right">תאריך שימוש</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invitationCodes
                        .filter((c) => c.used_by)
                        .map((code) => (
                          <TableRow key={code.id} className="opacity-60">
                            <TableCell>
                              <code className="font-mono bg-muted px-2 py-1 rounded">
                                {code.code}
                              </code>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{roleLabels[code.role]}</Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {code.used_at
                                ? new Date(code.used_at).toLocaleDateString('he-IL')
                                : '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
