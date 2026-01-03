import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LogOut, Users, FileText, BarChart3, BookOpen } from 'lucide-react';
import { AdminDashboardCard } from '@/components/admin/AdminDashboardCard';
import { FloatingIconsBackground } from '@/components/FloatingIconsBackground';

export default function AdminDashboard() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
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
      title: 'הגשות',
      description: 'צפייה ובדיקת הגשות של תלמידים מכל הכיתות.',
      icon: FileText,
      to: '/admin/submissions',
      disabled: true,
      comingSoonText: 'בקרוב',
    },
    {
      title: 'נושאים ומשימות',
      description: 'ניהול נושאים, קבוצות משימות ושאלות.',
      icon: BookOpen,
      to: '/admin/topics',
      disabled: true,
      comingSoonText: 'בקרוב',
    },
    {
      title: 'דוחות',
      description: 'סטטיסטיקות והתקדמות תלמידים.',
      icon: BarChart3,
      to: '/admin/reports',
      disabled: true,
      comingSoonText: 'בקרוב',
    },
  ];

  return (
    <div className="min-h-screen bg-background relative">
      <FloatingIconsBackground />
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <div>
                <h1 className="text-xl font-rubik font-bold text-foreground">StemC</h1>
                <p className="text-sm text-muted-foreground">פאנל ניהול</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="bg-accent text-accent-foreground">
                  מנהל
                </Badge>
                <span className="text-sm font-medium text-foreground">
                  {profile?.full_name || 'מנהל'}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-rubik font-bold text-foreground mb-2">שלום, {profile?.full_name || 'מנהל'}</h2>
          <p className="text-muted-foreground">בחר באחת האפשרויות להמשך</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {adminCards.map((card) => (
            <AdminDashboardCard key={card.title} {...card} />
          ))}
        </div>
      </main>
    </div>
  );
}
