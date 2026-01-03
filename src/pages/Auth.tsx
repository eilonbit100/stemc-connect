import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, Lock, User, GraduationCap, Users, Shield, Atom, FlaskConical, Dna, Microscope, Lightbulb, Binary, Cpu, Puzzle } from 'lucide-react';
import { z } from 'zod';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

const usernameSchema = z.string().min(1, 'שם משתמש הוא שדה חובה');
const passwordSchema = z.string().min(6, 'הסיסמה חייבת להכיל לפחות 6 תווים');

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
    color: 'bg-blue-500/10 text-blue-600 border-blue-200',
  },
  admin: {
    label: 'מנהל',
    icon: Shield,
    description: 'ניהול מלא של המערכת',
    color: 'bg-blue-500/10 text-blue-600 border-blue-200',
  },
};

const floatingIcons = [
  { Icon: Atom, size: 32, x: '8%', y: '15%', delay: 0 },
  { Icon: FlaskConical, size: 40, x: '85%', y: '12%', delay: 1.2 },
  { Icon: Dna, size: 36, x: '12%', y: '65%', delay: 2.4 },
  { Icon: Microscope, size: 34, x: '88%', y: '55%', delay: 0.6 },
  { Icon: Lightbulb, size: 38, x: '45%', y: '8%', delay: 1.8 },
  { Icon: Binary, size: 28, x: '78%', y: '78%', delay: 3 },
  { Icon: Cpu, size: 36, x: '18%', y: '82%', delay: 3.6 },
  { Icon: Puzzle, size: 30, x: '92%', y: '35%', delay: 0.9 },
  { Icon: Atom, size: 24, x: '5%', y: '40%', delay: 2.1 },
  { Icon: FlaskConical, size: 26, x: '70%', y: '88%', delay: 4.2 },
];

export default function Auth() {
  const navigate = useNavigate();
  const { user, profile, signIn, loading: authLoading } = useAuth();
  
  const [selectedUserType, setSelectedUserType] = useState<UserType>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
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
    const newErrors: { username?: string; password?: string } = {};
    
    try {
      usernameSchema.parse(username);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.username = e.errors[0].message;
      }
    }

    try {
      passwordSchema.parse(password);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.password = e.errors[0].message;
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
      // Convert username to internal email format
      const internalEmail = `${username.toLowerCase()}@school.local`;
      
      const { error } = await signIn(internalEmail, password, selectedUserType);
      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          toast.error('שם משתמש או סיסמה שגויים');
        } else {
          toast.error(error.message);
        }
      } else {
        toast.success('התחברת בהצלחה!');
      }
    } finally {
      setLoading(false);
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
              <div className="w-full mt-4 p-4 bg-muted border border-border rounded-lg">
                <p className="text-sm text-foreground text-center mb-3">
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
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Floating Science Icons Background */}
      <div className="absolute inset-0 pointer-events-none">
        {floatingIcons.map((item, index) => (
          <item.Icon
            key={index}
            className="absolute text-primary/20 animate-float"
            style={{
              left: item.x,
              top: item.y,
              width: item.size,
              height: item.size,
              animationDelay: `${item.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Logo and Title */}
      <div className="flex flex-col items-center gap-4 mb-6 animate-fade-in relative z-10">
        <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center shadow-elegant">
          <GraduationCap className="w-8 h-8 text-primary-foreground" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gradient">StemC</h1>
          <p className="text-muted-foreground text-sm">בית ספר קיסריה</p>
        </div>
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md shadow-elegant animate-slide-up relative z-10" style={{ animationDelay: '0.1s' }}>
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-xl font-bold">התחברות</CardTitle>
          <CardDescription>הכנס את שם המשתמש והסיסמה שלך</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role selector */}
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

            <div className="space-y-2">
              <Label htmlFor="username">שם משתמש</Label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="username"
                  type="text"
                  placeholder="שם משתמש"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.toLowerCase());
                    setErrors({ ...errors, username: undefined });
                  }}
                  className="pr-10"
                  dir="ltr"
                />
              </div>
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username}</p>
              )}
            </div>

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
                  מתחבר...
                </>
              ) : (
                'התחברות'
              )}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <p className="text-sm text-muted-foreground">
              שכחת את הסיסמה? פנה למנהל המערכת
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <p className="text-sm text-muted-foreground mt-6 animate-fade-in relative z-10" style={{ animationDelay: '0.2s' }}>
        © 2024 StemC - בית ספר קיסריה
      </p>
    </div>
  );
}