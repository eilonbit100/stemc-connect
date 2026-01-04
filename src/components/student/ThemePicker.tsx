import { Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTheme, ThemeColor } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

const themes: { id: ThemeColor; label: string; color: string }[] = [
  { id: 'default', label: 'כחול', color: 'bg-primary' },
  { id: 'pink', label: 'ורוד', color: 'bg-pink-400' },
  { id: 'green', label: 'ירוק', color: 'bg-emerald-400' },
  { id: 'purple', label: 'סגול', color: 'bg-violet-400' },
  { id: 'orange', label: 'כתום', color: 'bg-orange-400' },
];

export function ThemePicker() {
  const { theme, changeTheme } = useTheme();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Palette className="h-5 w-5 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48" align="end">
        <div className="space-y-2">
          <p className="text-sm font-medium text-center mb-3">ערכת צבעים</p>
          <div className="flex justify-center gap-2">
            {themes.map((t) => (
              <button
                key={t.id}
                onClick={() => changeTheme(t.id)}
                className={cn(
                  'w-8 h-8 rounded-full transition-all duration-200 hover:scale-110',
                  t.color,
                  theme === t.id && 'ring-2 ring-offset-2 ring-foreground'
                )}
                title={t.label}
              />
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
