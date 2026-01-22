import { Users } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GroupStat, getMedalEmoji, getGradeColor, getGradeBgColor } from '@/hooks/useTeacherReportsData';

interface GroupsRankingProps {
  groupStats: GroupStat[];
}

export function GroupsRanking({ groupStats }: GroupsRankingProps) {
  if (groupStats.length === 0) return null;

  // Sort by avgGrade descending, then by submissions
  const sortedGroups = [...groupStats]
    .filter(g => g.avgGrade > 0 || g.totalSubmissions > 0)
    .sort((a, b) => {
      if (b.avgGrade !== a.avgGrade) return b.avgGrade - a.avgGrade;
      return b.totalSubmissions - a.totalSubmissions;
    });

  if (sortedGroups.length === 0) return null;

  return (
    <div className="bg-card border rounded-xl overflow-hidden">
      <div className="p-4 border-b flex items-center gap-2">
        <Users className="h-5 w-5 text-primary" />
        <h3 className="font-bold text-lg">דירוג קבוצות לפי ממוצע ציונים</h3>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">מיקום</TableHead>
              <TableHead>כיתה</TableHead>
              <TableHead className="text-center">קבוצה</TableHead>
              <TableHead className="text-center">תלמידים</TableHead>
              <TableHead className="text-center">הגשות</TableHead>
              <TableHead className="text-center">אושרו</TableHead>
              <TableHead className="text-center">ציון ממוצע</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedGroups.map((group, index) => (
              <TableRow key={`${group.classId}-${group.groupNumber}`}>
                <TableCell className="text-center text-lg font-bold">
                  {getMedalEmoji(index + 1)}
                </TableCell>
                <TableCell className="font-medium">{group.className}</TableCell>
                <TableCell className="text-center font-medium">קבוצה {group.groupNumber}</TableCell>
                <TableCell className="text-center text-muted-foreground">{group.studentsCount}</TableCell>
                <TableCell className="text-center">{group.totalSubmissions}</TableCell>
                <TableCell className="text-center text-green-600">{group.approvedCount}</TableCell>
                <TableCell className="text-center">
                  {group.avgGrade > 0 ? (
                    <span className={`px-3 py-1 rounded-lg font-bold inline-block ${getGradeBgColor(group.avgGrade)} ${getGradeColor(group.avgGrade)}`}>
                      {group.avgGrade}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
