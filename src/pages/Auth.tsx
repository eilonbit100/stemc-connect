import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, Lock, User, Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { FloatingIconsBackground } from '@/components/FloatingIconsBackground';

// Normalize username: trim whitespace and convert to lowercase
const normalizeUsername = (input: string): string => {
  return input.trim().replace(/\s+/g, '').toLowerCase();
};

// Build internal email - handle both username and full email input
const buildInternalEmail = (input: string): string => {
  const normalized = normalizeUsername(input);
  if (normalized.includes('@')) {
    return normalized;
  }
  return `${normalized}@school.local`;
};

const usernameSchema = z.string()
  .min(1, 'שם משתמש הוא שדה חובה')
  .refine(
    (val) => !/\s/.test(val.trim()),
    { message: 'שם משתמש לא יכול להכיל רווחים' }
  )
  .refine(
    (val) => {
      const cleaned = val.trim().replace(/\s+/g, '').toLowerCase();
      // Allow full email or username with letters, numbers, dots, underscores, hyphens
      if (cleaned.includes('@')) {
        return /^[a-z0-9._-]+@[a-z0-9.-]+$/.test(cleaned);
      }
      return /^[a-z0-9._-]+$/.test(cleaned);
    },
    { message: 'שם משתמש יכול להכיל רק אותיות אנגליות קטנות, מספרים, נקודות, קווים תחתונים ומקפים' }
  );

const passwordSchema = z.string().min(6, 'הסיסמה חייבת להכיל לפחות 6 תווים');

export default function Auth() {
  const navigate = useNavigate();
  const {
    user,
    profile,
    signIn,
    loading: authLoading
  } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    username?: string;
    password?: string;
  }>({});
  const [showPassword, setShowPassword] = useState(false);
  const [preparingAccount, setPreparingAccount] = useState(false);
  const [noAdminExists, setNoAdminExists] = useState(false);

  // Check if admin exists when user is logged in but has no profile
  useEffect(() => {
    const checkAdminExists = async () => {
      if (user && !profile) {
        // Check if any admin exists
        const {
          data
        } = await supabase.from('profiles').select('id').eq('role', 'admin').eq('is_active', true).limit(1);
        setNoAdminExists(!data || data.length === 0);
      }
    };
    checkAdminExists();
  }, [user, profile]);
  useEffect(() => {
    if (user && profile) {
      if (profile.role === 'student') {
        navigate('/student', {
          replace: true
        });
      } else {
        navigate('/dashboard', {
          replace: true
        });
      }
    } else if (user && !profile && !authLoading) {
      // User is logged in but no profile - show preparing message
      setPreparingAccount(true);
    }
  }, [user, profile, authLoading, navigate]);
  const validateForm = () => {
    const newErrors: {
      username?: string;
      password?: string;
    } = {};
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
      // Convert username to internal email format with proper normalization
      const internalEmail = buildInternalEmail(username);
      const {
        error
      } = await signIn(internalEmail, password);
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
      const {
        data,
        error
      } = await supabase.functions.invoke('bootstrap-admin');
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
    return <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>;
  }

  // Show preparing account state when user logged in but no profile yet
  if (preparingAccount && user && !profile) {
    return <div className="min-h-screen gradient-hero flex flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-elegant">
          <CardHeader className="text-center">
            <CardTitle className="text-xl font-bold">מכינים את החשבון...</CardTitle>
            <CardDescription>אנא המתן רגע</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            
            {noAdminExists && <div className="w-full mt-4 p-4 bg-muted border border-border rounded-lg">
                <p className="text-sm text-foreground text-center mb-3">
                  לא קיים מנהל במערכת. האם תרצה להיות המנהל הראשי?
                </p>
                <Button onClick={handleBootstrapAdmin} disabled={loading} className="w-full" variant="default">
                  {loading ? <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      מעבד...
                    </> : 'הגדר אותי כמנהל ראשי'}
                </Button>
              </div>}
          </CardContent>
        </Card>
      </div>;
  }
  return <div className="min-h-screen gradient-hero flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <FloatingIconsBackground />

      {/* Logo and Title */}
      <div className="flex flex-col items-center gap-4 mb-6 animate-fade-in relative z-10">
        <span className="text-6xl">🎓</span>
        <div className="text-center">
          <h1 className="text-2xl font-rubik font-bold text-gradient">StemC</h1>
          <p className="text-muted-foreground text-sm">בית ספר קיסריה</p>
        </div>
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md shadow-elegant animate-slide-up relative z-10" style={{
      animationDelay: '0.1s'
    }}>
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-xl font-rubik font-bold">התחברות</CardTitle>
          <CardDescription>הכנס את שם המשתמש והסיסמה שלך</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">שם משתמש</Label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input id="username" type="text" placeholder="שם משתמש" value={username} onChange={e => {
                  // Trim on paste/input but allow typing
                  const value = e.target.value;
                  setUsername(value.toLowerCase());
                  setErrors({
                    ...errors,
                    username: undefined
                  });
                }} className="pr-10" dir="ltr" />
              </div>
              <p className="text-xs text-muted-foreground">הקלד שם משתמש בלבד, ללא רווחים</p>
              {errors.username && <p className="text-sm text-destructive">{errors.username}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">סיסמה</Label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="הכנס סיסמה" 
                  value={password} 
                  onChange={e => {
                    setPassword(e.target.value);
                    setErrors({
                      ...errors,
                      password: undefined
                    });
                  }} 
                  className="pr-10 pl-10" 
                  dir="ltr" 
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
            </div>

            <Button type="submit" variant="gradient" size="lg" className="w-full" disabled={loading}>
              {loading ? <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  מתחבר...
                </> : 'התחברות'}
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
      <p className="text-sm text-muted-foreground mt-6 animate-fade-in relative z-10" style={{
      animationDelay: '0.2s'
    }}>© 2026 StemC - בית ספר קיסריה</p>
    </div>;
}