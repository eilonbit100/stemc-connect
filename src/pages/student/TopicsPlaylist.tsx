import { useNavigate } from 'react-router-dom';
import { getTimeBasedGreeting } from '@/lib/greetings';
import { StudentLayout } from '@/components/student/StudentLayout';
import { TopicCard } from '@/components/student/TopicCard';
import { useTopics } from '@/hooks/useTopics';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/skeleton';

export default function TopicsPlaylist() {
  const { profile } = useAuth();
  const { data: topics, isLoading, error } = useTopics();
  const navigate = useNavigate();
  
  const isOpenMode = profile?.is_open_mode ?? false;

  const handleTopicClick = (topicId: string) => {
    navigate(`/student/topic/${topicId}`);
  };

  return (
    <StudentLayout>
      {/* Welcome Section */}
      <div className="mb-8 animate-fade-in">
        <h2 className="text-2xl font-bold mb-2">
          {getTimeBasedGreeting()}, {profile?.full_name || 'תלמיד'}! 👋
        </h2>
        <p className="text-muted-foreground">בחר נושא כדי להתחיל ללמוד</p>
      </div>

      {/* Topics Grid */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-4 text-foreground">פלייליסט נושאים</h3>
        
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-[180px] rounded-2xl" />
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-12 text-destructive">
            אירעה שגיאה בטעינת הנושאים
          </div>
        )}

        {topics && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {topics.map((topic, index) => (
              <div 
                key={topic.id} 
                className="animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <TopicCard
                  name={topic.name}
                  icon={topic.icon}
                  isEnabled={topic.is_enabled || isOpenMode}
                  comingSoonText={topic.coming_soon_text}
                  onClick={() => handleTopicClick(topic.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
