import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, BarChart3, TrendingUp, CheckCircle, Clock, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTeacherClasses } from '@/hooks/useAdminData';
import { useTeacherSubmissions } from '@/hooks/useTeacherSubmissions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useTeacherReportsData } from '@/hooks/useTeacherReportsData';
import { useTeacherStudentsWithGroups } from '@/hooks/useTeacherGroupStats';
import { InsightsCards } from '@/components/teacher/reports/InsightsCards';
import { QuestionsSection } from '@/components/teacher/reports/QuestionsSection';
import { ClassComparisonChart } from '@/components/teacher/reports/ClassComparisonChart';
import { GroupsRanking } from '@/components/teacher/reports/GroupsRanking';

export default function TeacherReportsPage() {
  const navigate = useNavigate();
  const { data: classes, isLoading: classesLoading } = useTeacherClasses();
  const { data: submissions, isLoading: submissionsLoading } = useTeacherSubmissions();
  const { data: studentsWithGroups, isLoading: groupsLoading } = useTeacherStudentsWithGroups();

  const {
    topQuestions,
    lowQuestions,
    classStats,
    groupStats,
    topClass,
    topGroup,
  } = useTeacherReportsData(submissions, classes, studentsWithGroups);

  const isLoading = classesLoading || submissionsLoading || groupsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container px-4 py-8">
          <Skeleton className="h-10 w-40 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  // Calculate stats
  const totalSubmissions = submissions?.length || 0;
  const pendingSubmissions = submissions?.filter(s => 
    s.status === 'submitted' || s.status === 'waiting_review'
  ).length || 0;
  const approvedSubmissions = submissions?.filter(s => s.status === 'approved').length || 0;
  
  const avgGrade = submissions?.filter(s => s.grade !== null).length 
    ? Math.round(
        submissions
          .filter(s => s.grade !== null)
          .reduce((acc, s) => acc + (s.grade || 0), 0) / 
        submissions.filter(s => s.grade !== null).length
      )
    : 0;

  // Get stats per class
  const getClassStats = (classId: string) => {
    const classSubmissions = submissions?.filter(s => s.class_id === classId) || [];
    const pending = classSubmissions.filter(s => 
      s.status === 'submitted' || s.status === 'waiting_review'
    ).length;
    const approved = classSubmissions.filter(s => s.status === 'approved').length;
    const returned = classSubmissions.filter(s => s.status === 'returned').length;
    const graded = classSubmissions.filter(s => s.grade !== null);
    const avg = graded.length 
      ? Math.round(graded.reduce((acc, s) => acc + (s.grade || 0), 0) / graded.length)
      : 0;
    
    return { total: classSubmissions.length, pending, approved, returned, avgGrade: avg };
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container px-4 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/dashboard')}>
            <ArrowRight className="h-4 w-4 ml-2" />
            חזרה
          </Button>
          <div>
            <h1 className="text-2xl font-bold">נתונים וסטטיסטיקות</h1>
            <p className="text-muted-foreground">סיכום התקדמות התלמידים</p>
          </div>
        </div>

        {/* Overall Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            icon={FileText} 
            label="סה״כ הגשות" 
            value={totalSubmissions}
            iconColor="text-blue-600"
            bgColor="bg-blue-500/10"
          />
          <StatCard 
            icon={Clock} 
            label="ממתינות לבדיקה" 
            value={pendingSubmissions}
            iconColor="text-orange-600"
            bgColor="bg-orange-500/10"
          />
          <StatCard 
            icon={CheckCircle} 
            label="הגשות שאושרו" 
            value={approvedSubmissions}
            iconColor="text-green-600"
            bgColor="bg-green-500/10"
          />
          <StatCard 
            icon={TrendingUp} 
            label="ציון ממוצע" 
            value={avgGrade || '-'}
            iconColor="text-purple-600"
            bgColor="bg-purple-500/10"
          />
        </div>

        {/* Quick Insights */}
        <InsightsCards topClass={topClass} topGroup={topGroup} />

        {/* Questions Analysis */}
        <QuestionsSection topQuestions={topQuestions} lowQuestions={lowQuestions} />

        {/* Class Comparison Chart */}
        <ClassComparisonChart classStats={classStats} />

        {/* Groups Ranking */}
        <GroupsRanking groupStats={groupStats} />

        {/* Per Class Stats */}
        {classes && classes.length > 0 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">נתונים מפורטים לפי כיתה</h2>
            
            {classes.length === 1 ? (
              <ClassStatsCard 
                className={classes[0].name}
                studentsCount={classes[0].students_count || 0}
                stats={getClassStats(classes[0].id)}
              />
            ) : (
              <Tabs defaultValue={classes[0].id} className="space-y-4">
                <TabsList className="flex flex-wrap h-auto gap-2 bg-muted/50 p-2">
                  {classes.map((cls) => (
                    <TabsTrigger
                      key={cls.id}
                      value={cls.id}
                      className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2"
                    >
                      {cls.name}
                      <Badge variant="secondary" className="mr-1">
                        {cls.students_count}
                      </Badge>
                    </TabsTrigger>
                  ))}
                </TabsList>

                {classes.map((cls) => (
                  <TabsContent key={cls.id} value={cls.id}>
                    <ClassStatsCard 
                      className={cls.name}
                      studentsCount={cls.students_count || 0}
                      stats={getClassStats(cls.id)}
                    />
                  </TabsContent>
                ))}
              </Tabs>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  iconColor, 
  bgColor 
}: { 
  icon: React.ElementType; 
  label: string; 
  value: number | string; 
  iconColor: string;
  bgColor: string;
}) {
  return (
    <div className="bg-card border rounded-xl p-6 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl ${bgColor} flex items-center justify-center`}>
        <Icon className={`h-6 w-6 ${iconColor}`} />
      </div>
      <div>
        <p className="text-3xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function ClassStatsCard({ 
  className, 
  studentsCount, 
  stats 
}: { 
  className: string; 
  studentsCount: number;
  stats: { total: number; pending: number; approved: number; returned: number; avgGrade: number };
}) {
  return (
    <div className="bg-card border rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold">כיתה {className}</h3>
          <p className="text-muted-foreground">{studentsCount} תלמידים</p>
        </div>
        <BarChart3 className="h-8 w-8 text-muted-foreground" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="text-center p-4 rounded-lg bg-muted/50">
          <p className="text-2xl font-bold text-primary">{stats.total}</p>
          <p className="text-sm text-muted-foreground">הגשות</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-yellow-500/10">
          <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
          <p className="text-sm text-muted-foreground">ממתינות</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-green-500/10">
          <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
          <p className="text-sm text-muted-foreground">אושרו</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-blue-500/10">
          <p className="text-2xl font-bold text-blue-600">{stats.avgGrade || '-'}</p>
          <p className="text-sm text-muted-foreground">ציון ממוצע</p>
        </div>
      </div>
    </div>
  );
}
