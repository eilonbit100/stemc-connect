import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { GraduationCap, LogOut, User, Users, FileText, School } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SubmissionsTable } from '@/components/teacher/SubmissionsTable';
import { TeachersTab } from '@/components/admin/TeachersTab';
import { ClassesTab } from '@/components/admin/ClassesTab';
import { TeacherClassesView } from '@/components/teacher/TeacherClassesView';

export default function TeacherDashboard() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const isAdmin = profile?.role === 'admin';

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  const getRoleBadge = () => {
    if (isAdmin) {
      return <Badge className="bg-accent text-accent-foreground">מנהל</Badge>;
    }
    return <Badge variant="secondary">מורה</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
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
              {getRoleBadge()}
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground hidden sm:inline">
                  {profile?.full_name || (isAdmin ? 'מנהל' : 'מורה')}
                </span>
              </div>
            </div>
            {isAdmin && (
              <Button variant="outline" size="sm" onClick={() => navigate('/admin/users')}>
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline mr-2">משתמשים וקודים</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline mr-2">התנתק</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container px-4 py-8">
        {isAdmin ? (
          // Admin View - Full management interface
          <Tabs defaultValue="submissions" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div className="animate-fade-in">
                <h2 className="text-2xl font-bold">לוח בקרה</h2>
                <p className="text-muted-foreground">ניהול מערכת StemC</p>
              </div>
              <TabsList className="grid grid-cols-3 w-full sm:w-auto">
                <TabsTrigger value="submissions" className="gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">הגשות</span>
                </TabsTrigger>
                <TabsTrigger value="teachers" className="gap-2">
                  <Users className="h-4 w-4" />
                  <span className="hidden sm:inline">מורים</span>
                </TabsTrigger>
                <TabsTrigger value="classes" className="gap-2">
                  <School className="h-4 w-4" />
                  <span className="hidden sm:inline">כיתות</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="submissions">
              <SubmissionsTable />
            </TabsContent>

            <TabsContent value="teachers">
              <TeachersTab />
            </TabsContent>

            <TabsContent value="classes">
              <ClassesTab />
            </TabsContent>
          </Tabs>
        ) : (
          // Teacher View - Limited interface
          <Tabs defaultValue="submissions" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div className="animate-fade-in">
                <h2 className="text-2xl font-bold">שלום, {profile?.full_name || 'מורה'}</h2>
                <p className="text-muted-foreground">ניהול הגשות וכיתות</p>
              </div>
              <TabsList className="grid grid-cols-2 w-full sm:w-auto">
                <TabsTrigger value="submissions" className="gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">הגשות</span>
                </TabsTrigger>
                <TabsTrigger value="classes" className="gap-2">
                  <School className="h-4 w-4" />
                  <span className="hidden sm:inline">הכיתות שלי</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="submissions">
              <SubmissionsTable />
            </TabsContent>

            <TabsContent value="classes">
              <TeacherClassesView />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
