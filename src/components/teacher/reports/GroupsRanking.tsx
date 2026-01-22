import { Users } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GroupStat, getMedalEmoji, getGradeColor, getGradeBgColor } from '@/hooks/useTeacherReportsData';

interface GroupsRankingProps {
  groupStats: GroupStat[];
}

export function GroupsRanking({ groupStats }: GroupsRankingProps) {
  if (groupStats.length === 0) return null;

  // Sort by avgGrade descending
  const sortedGroups = [...groupStats].sort((a, b) => b.avgGrade - a.avgGrade);

  return (
    <div className="bg-card border rounded-xl overflow-hidden">
      <div className="p-4 border-b flex items-center gap-2">
        <Users className="h-5 w-5 text-primary" />
        <h3 className="font-bold text-lg">דירוג כיתות</h3>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">מיקום</TableHead>
              <TableHead>כיתה</TableHead>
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
                <TableCell className="text-center">{group.totalSubmissions}</TableCell>
                <TableCell className="text-center">{group.approvedCount}</TableCell>
                <TableCell className="text-center">
                  <span className={`px-3 py-1 rounded-lg font-bold inline-block ${getGradeBgColor(group.avgGrade)} ${getGradeColor(group.avgGrade)}`}>
                    {group.avgGrade || '-'}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
