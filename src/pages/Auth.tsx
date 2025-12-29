import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, Mail, Lock, User, ArrowLeft, GraduationCap, KeyRound } from 'lucide-react';
import { z } from 'zod';
import { validateAndUseInvitationCode } from '@/hooks/useInvitationCodes';

const emailSchema = z.string().email('כתובת אימייל לא תקינה');
const passwordSchema = z.string().min(6, 'הסיסמה חייבת להכיל לפחות 6 תווים');

type AuthMode = 'login' | 'signup' | 'forgot-password';

export default function Auth() {
  const navigate = useNavigate();
  const { user, profile, signIn, signUp, resetPassword, loading: authLoading } = useAuth();
  
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (user && profile) {
      if (profile.role === 'student') {
        navigate('/student', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, profile, navigate]);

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
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast.error('פרטי התחברות שגויים');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('התחברת בהצלחה!');
        }
      } else if (mode === 'signup') {
        const { error, data } = await signUp(email, password, fullName);
        if (error) {
          if (error.message.includes('already registered')) {
            toast.error('המשתמש כבר רשום במערכת');
          } else {
            toast.error(error.message);
          }
        } else {
          // If invitation code was provided, apply it
          if (invitationCode.trim() && data?.user?.id) {
            const result = await validateAndUseInvitationCode(invitationCode.trim(), data.user.id);
            if (result.valid) {
              toast.success(`נרשמת בהצלחה כ${result.role === 'teacher' ? 'מורה' : 'מנהל'}!`);
            } else {
              toast.warning(result.error || 'קוד ההזמנה לא תקין, נרשמת כתלמיד');
            }
          } else {
            toast.success('נרשמת בהצלחה! מתחבר...');
          }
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
      case 'signup': return 'הרשמה';
      case 'forgot-password': return 'שכחתי סיסמה';
    }
  };

  const getDescription = () => {
    switch (mode) {
      case 'login': return 'הכנס את פרטי ההתחברות שלך';
      case 'signup': return 'צור חשבון חדש במערכת';
      case 'forgot-password': return 'הכנס את כתובת האימייל שלך לאיפוס סיסמה';
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center p-4">
      {/* Logo and Title */}
      <div className="flex flex-col items-center gap-4 mb-8 animate-fade-in">
        <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center shadow-elegant">
          <GraduationCap className="w-10 h-10 text-primary-foreground" />
        </div>
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gradient">StemC</h1>
          <p className="text-muted-foreground mt-1">בית ספר קיסריה</p>
        </div>
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md shadow-elegant animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-2xl font-bold">{getTitle()}</CardTitle>
          <CardDescription>{getDescription()}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-2">
                <Label htmlFor="fullName">שם מלא</Label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="הכנס שם מלא"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pr-10"
                    dir="rtl"
                  />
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

            {mode === 'signup' && (
              <div className="space-y-2">
                <Label htmlFor="invitationCode">קוד הזמנה (למורים/מנהלים)</Label>
                <div className="relative">
                  <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="invitationCode"
                    type="text"
                    placeholder="השאר ריק להרשמה כתלמיד"
                    value={invitationCode}
                    onChange={(e) => setInvitationCode(e.target.value.toUpperCase())}
                    className="pr-10 font-mono"
                    dir="ltr"
                    maxLength={8}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  אם קיבלת קוד הזמנה ממנהל, הכנס אותו כאן
                </p>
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

          <div className="mt-6 space-y-3">
            {mode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => setMode('forgot-password')}
                  className="w-full text-sm text-primary hover:underline"
                >
                  שכחתי סיסמה
                </button>
                <div className="text-center text-sm text-muted-foreground">
                  אין לך חשבון?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-primary font-medium hover:underline"
                  >
                    הרשם עכשיו
                  </button>
                </div>
              </>
            )}

            {mode === 'signup' && (
              <div className="text-center text-sm text-muted-foreground">
                יש לך כבר חשבון?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-primary font-medium hover:underline"
                >
                  התחבר
                </button>
              </div>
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
      <p className="text-sm text-muted-foreground mt-8 animate-fade-in" style={{ animationDelay: '0.2s' }}>
        © 2024 StemC - בית ספר קיסריה
      </p>
    </div>
  );
}
