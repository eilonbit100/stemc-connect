import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SubmissionsTable } from '@/components/teacher/SubmissionsTable';

export default function TeacherSubmissionsPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => navigate('/dashboard')}>
            <ArrowRight className="h-4 w-4 ml-2" />
            חזרה
          </Button>
          <div>
            <h1 className="text-2xl font-bold">הגשות לבדיקה</h1>
            <p className="text-muted-foreground">צפייה ובדיקת הגשות של תלמידים</p>
          </div>
        </div>

        <SubmissionsTable />
      </div>
    </div>
  );
}
