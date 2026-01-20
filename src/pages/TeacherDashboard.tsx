import { useAuth } from '@/hooks/useAuth';
import { getTimeBasedGreeting } from '@/lib/greetings';
import { Button } from '@/components/ui/button';
import { LogOut, User, Users, FileText, School, BookOpen, BarChart3, Pencil, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { AdminDashboardCard } from '@/components/admin/AdminDashboardCard';
import { usePendingSubmissionsCount } from '@/hooks/useTeacherStats';
import { useTeacherClasses } from '@/hooks/useAdminData';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { FloatingIconsBackground } from '@/components/FloatingIconsBackground';
import { useMyTopicPermissions } from '@/hooks/useTeacherTopicPermissions';
import { useDangerousMessages } from '@/hooks/useDangerousMessages';

export default function TeacherDashboard() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const isAdmin = profile?.role === 'admin';
  const { data: pendingCount } = usePendingSubmissionsCount();
  const { data: teacherClasses } = useTeacherClasses();
  const { data: myTopicPermissions } = useMyTopicPermissions();
  const { newMessagesCount } = useDangerousMessages();

  const hasTopicPermissions = !isAdmin && myTopicPermissions && myTopicPermissions.length > 0;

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

  const adminCards = [
    {
      title: 'משתמשים',
      description: 'ניהול תלמידים, מורים ומנהלים. שיוך לכיתות ועדכון פרטים.',
      icon: Users,
      to: '/admin/users',
      disabled: false,
    },
    {
      title: 'משימות',
      description: 'ניהול תחומים, נושאי STEM ומשימות לתלמידים.',
      icon: BookOpen,
      to: '/admin/topics',
      disabled: false,
    },
    {
      title: 'הגשות',
      description: 'צפייה ובדיקת הגשות של תלמידים מכל הכיתות.',
      icon: FileText,
      to: '/teacher/submissions',
      disabled: false,
    },
    {
      title: 'דוחות',
      description: 'סטטיסטיקות והתקדמות תלמידים.',
      icon: BarChart3,
      to: '/teacher/reports',
      disabled: false,
    },
    {
      title: 'הודעות מסוכנות',
      description: newMessagesCount > 0 
        ? `${newMessagesCount} הודעות חדשות לבדיקה`
        : 'ניהול הודעות חסומות בצ׳אט',
      icon: AlertTriangle,
      to: '/admin/dangerous-messages',
      disabled: false,
      badge: newMessagesCount > 0 ? newMessagesCount : undefined,
    },
  ];

  // Teacher cards - limited view
  const teacherCards = [
    {
      title: 'התלמידים שלי',
      description: teacherClasses?.length === 1 
        ? `כיתה ${teacherClasses[0].name} - ${teacherClasses[0].students_count || 0} תלמידים`
        : `${teacherClasses?.length || 0} כיתות, ${teacherClasses?.reduce((acc, c) => acc + (c.students_count || 0), 0) || 0} תלמידים`,
      icon: Users,
      to: '/teacher/students',
      disabled: false,
    },
    {
      title: 'הגשות לבדיקה',
      description: pendingCount && pendingCount > 0 
        ? `${pendingCount} הגשות ממתינות לבדיקה`
        : 'צפייה ובדיקת הגשות של תלמידים',
      icon: FileText,
      to: '/teacher/submissions',
      disabled: false,
    },
    {
      title: 'נתונים וסטטיסטיקות',
      description: 'סיכום התקדמות התלמידים וציונים',
      icon: BarChart3,
      to: '/teacher/reports',
      disabled: false,
    },
    {
      title: 'הודעות מסוכנות',
      description: newMessagesCount > 0 
        ? `${newMessagesCount} הודעות חדשות לבדיקה`
        : 'ניהול הודעות חסומות בצ׳אט',
      icon: AlertTriangle,
      to: '/teacher/dangerous-messages',
      disabled: false,
      badge: newMessagesCount > 0 ? newMessagesCount : undefined,
    },
    // Add content editing card only for teachers with topic permissions
    ...(hasTopicPermissions ? [{
      title: 'עריכת תוכן',
      description: `עריכת משימות ושאלות ב-${myTopicPermissions.length} נושאים`,
      icon: Pencil,
      to: '/admin/topics',
      disabled: false,
    }] : []),
  ];

  return (
    <div className="min-h-screen bg-background relative">
      <FloatingIconsBackground />
      <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="container flex h-14 xs:h-16 items-center justify-between px-3 xs:px-4">
          <div className="flex items-center gap-2 xs:gap-3">
            <span className="text-2xl xs:text-3xl">🎓</span>
            <div>
              <h1 className="text-base xs:text-lg font-rubik font-bold text-gradient">StemC</h1>
              <p className="text-xs text-muted-foreground hidden xs:block">
                {isAdmin ? 'פאנל ניהול' : 'בית ספר קיסריה'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 xs:gap-4">
            <NotificationBell />
            <div className="hidden xs:flex items-center gap-2 text-sm">
              {getRoleBadge()}
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground hidden sm:inline">
                  {profile?.full_name || (isAdmin ? 'מנהל' : 'מורה')}
                </span>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="h-8 xs:h-9 px-2 xs:px-3">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline mr-2">התנתק</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container px-3 xs:px-4 py-6 xs:py-8">
        <div className="space-y-6 xs:space-y-8">
          <div className="animate-fade-in">
            <h2 className="text-xl xs:text-2xl font-rubik font-bold">{getTimeBasedGreeting()}, {profile?.full_name || (isAdmin ? 'מנהל' : 'מורה')}</h2>
            <p className="text-sm xs:text-base text-muted-foreground">בחר באחת האפשרויות להמשך</p>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 xs:gap-6">
            {(isAdmin ? adminCards : teacherCards).map((card) => (
              <AdminDashboardCard key={card.title} {...card} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
