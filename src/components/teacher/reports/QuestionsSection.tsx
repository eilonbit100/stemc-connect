import { Star, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { QuestionStat, getGradeColor, getGradeBgColor } from '@/hooks/useTeacherReportsData';

interface QuestionsSectionProps {
  topQuestions: QuestionStat[];
  lowQuestions: QuestionStat[];
}

export function QuestionsSection({ topQuestions, lowQuestions }: QuestionsSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Top Questions */}
      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="p-4 border-b bg-green-500/5 flex items-center gap-2">
          <Star className="h-5 w-5 text-green-600" />
          <h3 className="font-bold text-lg">שאלות עם הציונים הגבוהים ביותר</h3>
        </div>
        <div className="divide-y">
          {topQuestions.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              אין מספיק נתונים להצגה
            </div>
          ) : (
            topQuestions.map((q, i) => (
              <div key={q.id} className="p-4 flex items-center justify-between gap-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="text-lg font-bold text-muted-foreground w-6">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{q.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {q.topicName} • {q.taskGroupName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {q.count} תשובות
                  </Badge>
                  <div className={`px-3 py-1 rounded-lg font-bold ${getGradeBgColor(q.avgGrade)} ${getGradeColor(q.avgGrade)}`}>
                    {q.avgGrade}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Low Questions */}
      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="p-4 border-b bg-orange-500/5 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-600" />
          <h3 className="font-bold text-lg">שאלות שדורשות תשומת לב</h3>
        </div>
        <div className="divide-y">
          {lowQuestions.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <p className="text-green-600 font-medium"><span className="unicode-bidi-isolate">🎉</span> מצוין!</p>
              <p className="text-sm">כל השאלות עם ציונים טובים</p>
            </div>
          ) : (
            lowQuestions.map((q, i) => (
              <div key={q.id} className="p-4 flex items-center justify-between gap-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="text-lg font-bold text-muted-foreground w-6">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{q.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {q.topicName} • {q.taskGroupName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {q.count} תשובות
                  </Badge>
                  <div className={`px-3 py-1 rounded-lg font-bold ${getGradeBgColor(q.avgGrade)} ${getGradeColor(q.avgGrade)}`}>
                    {q.avgGrade}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
