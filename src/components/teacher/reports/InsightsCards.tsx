import { Trophy, Users } from 'lucide-react';
import { ClassStat, GroupStat } from '@/hooks/useTeacherReportsData';

interface InsightsCardsProps {
  topClass: ClassStat | null;
  topGroup: GroupStat | null;
}

export function InsightsCards({ topClass, topGroup }: InsightsCardsProps) {
  if (!topClass && !topGroup) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {topClass && (
        <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-xl p-6 flex items-center gap-4">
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
      )}

      {topGroup && (
        <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl p-6 flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-blue-500/20 flex items-center justify-center">
            <Users className="h-7 w-7 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">הקבוצה המובילה</p>
            <p className="text-xl font-bold">קבוצה {topGroup.groupNumber} - {topGroup.className}</p>
            <p className="text-sm text-muted-foreground">
              ציון ממוצע: <span className="font-semibold text-blue-600">{topGroup.avgGrade}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
