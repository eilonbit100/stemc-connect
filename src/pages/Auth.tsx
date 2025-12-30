import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, Mail, Lock, User, ArrowLeft, GraduationCap, Users, Shield } from 'lucide-react';
import { z } from 'zod';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

const emailSchema = z.string().email('כתובת אימייל לא תקינה');
const passwordSchema = z.string().min(6, 'הסיסמה חייבת להכיל לפחות 6 תווים');

type AuthMode = 'login' | 'forgot-password';
type UserType = 'student' | 'teacher' | 'admin';

const userTypeConfig: Record<UserType, { label: string; icon: typeof GraduationCap; description: string; color: string }> = {
  student: {
    label: 'תלמיד',
    icon: GraduationCap,
    description: 'כניסה לפעילויות ומשימות',
    color: 'bg-blue-500/10 text-blue-600 border-blue-200',
  },
  teacher: {
    label: 'מורה',
    icon: Users,
    description: 'ניהול כיתות והגשות',
    color: 'bg-green-500/10 text-green-600 border-green-200',
  },
  admin: {
    label: 'מנהל',
    icon: Shield,
    description: 'ניהול מלא של המערכת',
    color: 'bg-purple-500/10 text-purple-600 border-purple-200',
  },
};

export default function Auth() {
  const navigate = useNavigate();
  const { user, profile, signIn, signUp, resetPassword, loading: authLoading } = useAuth();
  
  const [mode, setMode] = useState<AuthMode>('login');
  const [selectedUserType, setSelectedUserType] = useState<UserType>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [preparingAccount, setPreparingAccount] = useState(false);
  const [noAdminExists, setNoAdminExists] = useState(false);

  // Check if admin exists when user is logged in but has no profile
  useEffect(() => {
    const checkAdminExists = async () => {
      if (user && !profile) {
        // Check if any admin exists
        const { data } = await supabase
          .from('profiles')
          .select('id')
          .eq('role', 'admin')
          .eq('is_active', true)
          .limit(1);
        
        setNoAdminExists(!data || data.length === 0);
      }
    };
    
    checkAdminExists();
  }, [user, profile]);

  useEffect(() => {
    if (user && profile) {
      if (profile.role === 'student') {
        navigate('/student', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } else if (user && !profile && !authLoading) {
      // User is logged in but no profile - show preparing message
      setPreparingAccount(true);
    }
  }, [user, profile, authLoading, navigate]);

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};
    
    try {
      emailSchema.parse(email);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.email = e.errors[0].message;
      }
    }

    if (mode !== 'forgot-password') {
      try {
        passwordSchema.parse(password);
      } catch (e) {
        if (e instanceof z.ZodError) {
          newErrors.password = e.errors[0].message;
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password, selectedUserType);
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast.error('פרטי התחברות שגויים');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('התחברת בהצלחה!');
        }
      } else if (mode === 'forgot-password') {
        const { error } = await resetPassword(email);
        if (error) {
          toast.error(error.message);
        } else {
          toast.success('נשלח לך מייל לאיפוס סיסמה');
          setMode('login');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (mode) {
      case 'login': return 'התחברות';
      case 'forgot-password': return 'שכחתי סיסמה';
    }
  };

  const getDescription = () => {
    switch (mode) {
      case 'login': return 'הכנס את פרטי ההתחברות שלך';
      case 'forgot-password': return 'הכנס את כתובת האימייל שלך לאיפוס סיסמה';
    }
  };

  const handleBootstrapAdmin = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('bootstrap-admin');
      
      if (error) {
        toast.error('שגיאה בהגדרת מנהל ראשי');
        console.error('Bootstrap admin error:', error);
      } else if (data?.error) {
        toast.error(data.error);
      } else {
        toast.success('הוגדרת כמנהל ראשי!');
        // Reload the page to refresh profile
        window.location.reload();
      }
    } catch (err) {
      console.error('Bootstrap admin error:', err);
      toast.error('שגיאה בהגדרת מנהל ראשי');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // Show preparing account state when user logged in but no profile yet
  if (preparingAccount && user && !profile) {
    return (
      <div className="min-h-screen gradient-hero flex flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-elegant">
          <CardHeader className="text-center">
            <CardTitle className="text-xl font-bold">מכינים את החשבון...</CardTitle>
            <CardDescription>אנא המתן רגע</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            
            {noAdminExists && (
              <div className="w-full mt-4 p-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                <p className="text-sm text-amber-800 dark:text-amber-200 text-center mb-3">
                  לא קיים מנהל במערכת. האם תרצה להיות המנהל הראשי?
                </p>
                <Button
                  onClick={handleBootstrapAdmin}
                  disabled={loading}
                  className="w-full"
                  variant="default"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      מעבד...
                    </>
                  ) : (
                    'הגדר אותי כמנהל ראשי'
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center p-4">
      {/* Logo and Title */}
      <div className="flex flex-col items-center gap-4 mb-6 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center shadow-elegant">
          <GraduationCap className="w-8 h-8 text-primary-foreground" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gradient">StemC</h1>
          <p className="text-muted-foreground text-sm">בית ספר קיסריה</p>
        </div>
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md shadow-elegant animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-xl font-bold">{getTitle()}</CardTitle>
          <CardDescription>{getDescription()}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role selector inside card - only for login */}
            {mode === 'login' && (
              <div className="space-y-2">
                <Label>סוג משתמש</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(userTypeConfig) as UserType[]).map((type) => {
                    const config = userTypeConfig[type];
                    const Icon = config.icon;
                    const isSelected = selectedUserType === type;
                    
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedUserType(type)}
                        className={cn(
                          'flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border transition-all text-xs',
                          isSelected
                            ? `${config.color} border-current`
                            : 'bg-muted/50 border-transparent hover:bg-muted'
                        )}
                      >
                        <Icon className={cn('h-3.5 w-3.5', isSelected ? '' : 'text-muted-foreground')} />
                        <span className={cn('font-medium', isSelected ? '' : 'text-muted-foreground')}>
                          {config.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">אימייל</Label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="הכנס כתובת אימייל"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors({ ...errors, email: undefined });
                  }}
                  className="pr-10"
                  dir="ltr"
                />
              </div>
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>

            {mode !== 'forgot-password' && (
              <div className="space-y-2">
                <Label htmlFor="password">סיסמה</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="הכנס סיסמה"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrors({ ...errors, password: undefined });
                    }}
                    className="pr-10"
                    dir="ltr"
                  />
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password}</p>
                )}
              </div>
            )}

            <Button
              type="submit"
              variant="gradient"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  מעבד...
                </>
              ) : (
                getTitle()
              )}
            </Button>
          </form>

          <div className="mt-4 text-center">
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => setMode('forgot-password')}
                className="text-sm text-primary hover:underline"
              >
                שכחתי סיסמה
              </button>
            )}

            {mode === 'forgot-password' && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="flex items-center justify-center gap-2 w-full text-sm text-primary hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                חזרה להתחברות
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <p className="text-sm text-muted-foreground mt-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
        © 2024 StemC - בית ספר קיסריה
      </p>
    </div>
  );
}
