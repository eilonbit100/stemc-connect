import { Trophy } from 'lucide-react';
import { ClassStat } from '@/hooks/useTeacherReportsData';

interface InsightsCardsProps {
  topClass: ClassStat | null;
}

export function InsightsCards({ topClass }: InsightsCardsProps) {
  if (!topClass) return null;

  return (
    <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-xl p-6 flex items-center gap-4 max-w-md">
      <div className="w-14 h-14 rounded-xl bg-yellow-500/20 flex items-center justify-center">
        <Trophy className="h-7 w-7 text-yellow-600" />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">הכיתה המובילה</p>
        <p className="text-xl font-bold">{topClass.name}</p>
        <p className="text-sm text-muted-foreground">
          ציון ממוצע: <span className="font-semibold text-yellow-600">{topClass.avgGrade}</span>
        </p>
      </div>
    </div>
  );
}
