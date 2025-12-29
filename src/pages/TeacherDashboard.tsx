import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, LogOut, FileText, User, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';

export default function TeacherDashboard() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  const getRoleBadge = () => {
    if (profile?.role === 'admin') {
      return <Badge className="bg-accent text-accent-foreground">מנהל</Badge>;
    }
    return <Badge variant="secondary">מורה</Badge>;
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
              {getRoleBadge()}
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground hidden sm:inline">
                  {profile?.full_name || (profile?.role === 'admin' ? 'מנהל' : 'מורה')}
                </span>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline mr-2">התנתק</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container px-4 py-8">
        <div className="mb-8 animate-fade-in">
          <h2 className="text-2xl font-bold mb-2">
            שלום, {profile?.full_name || (profile?.role === 'admin' ? 'מנהל' : 'מורה')}! 👋
          </h2>
          <p className="text-muted-foreground">
            {profile?.role === 'admin' 
              ? 'ברוך הבא לפאנל הניהול'
              : 'ברוך הבא למערכת ניהול התוצרים'}
          </p>
        </div>

        {/* Skeleton Content */}
        <Card className="shadow-elegant animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              {profile?.role === 'admin' ? (
                <>
                  <Shield className="h-5 w-5 text-accent" />
                  פאנל ניהול
                </>
              ) : (
                <>
                  <FileText className="h-5 w-5 text-primary" />
                  ניהול תוצרים
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">שלב זה – מסך שלד</h3>
              <p className="text-muted-foreground max-w-md">
                תוכן יתווסף בהמשך. כאן תוכל לנהל הגשות, לכתוב הערות ולתת ציונים.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
