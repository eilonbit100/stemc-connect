import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { ClassStat } from '@/hooks/useTeacherReportsData';

interface ClassComparisonChartProps {
  classStats: ClassStat[];
}

export function ClassComparisonChart({ classStats }: ClassComparisonChartProps) {
  if (classStats.length === 0) return null;

  const chartData = classStats.map(c => ({
    name: c.name,
    avgGrade: c.avgGrade,
    submissions: c.totalSubmissions,
  }));

  const getBarColor = (grade: number): string => {
    if (grade >= 90) return 'hsl(142, 76%, 36%)'; // green
    if (grade >= 70) return 'hsl(217, 91%, 60%)'; // blue
    if (grade >= 55) return 'hsl(45, 93%, 47%)'; // yellow
    return 'hsl(0, 84%, 60%)'; // red
  };

  return (
    <div className="bg-card border rounded-xl overflow-hidden">
      <div className="p-4 border-b flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-primary" />
        <h3 className="font-bold text-lg">השוואת ציונים לפי כיתה</h3>
      </div>
      <div className="p-4">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 30 }}>
            <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} />
            <YAxis 
              type="category" 
              dataKey="name" 
              tickLine={false} 
              axisLine={false}
              width={80}
              tick={{ fontSize: 14 }}
            />
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-popover border rounded-lg shadow-lg p-3">
                      <p className="font-bold">{data.name}</p>
                      <p className="text-sm">ציון ממוצע: <span className="font-bold">{data.avgGrade}</span></p>
                      <p className="text-sm text-muted-foreground">{data.submissions} הגשות</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="avgGrade" radius={[0, 4, 4, 0]} maxBarSize={40}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.avgGrade)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
