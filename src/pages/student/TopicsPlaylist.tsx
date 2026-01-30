import { useNavigate } from 'react-router-dom';
import { getTimeBasedGreeting } from '@/lib/greetings';
import { StudentLayout } from '@/components/student/StudentLayout';
import { TopicCard } from '@/components/student/TopicCard';
import { useTopics } from '@/hooks/useTopics';
import { useAuth } from '@/hooks/useAuth';
import { useAllTopicsProgress } from '@/hooks/useTopicProgress';
import { useMaxWelcome } from '@/hooks/useMaxGreetings';
import { Skeleton } from '@/components/ui/skeleton';

export default function TopicsPlaylist() {
  // Show Max welcome greeting on first visit or returning user
  useMaxWelcome();
  const { profile } = useAuth();
  const { data: topics, isLoading, error } = useTopics();
  const navigate = useNavigate();

  // Get progress for all enabled topics
  const enabledTopicIds = topics?.filter(t => t.is_enabled).map(t => t.id) || [];
  const { data: progressMap } = useAllTopicsProgress(enabledTopicIds);

  const handleTopicClick = (topicId: string) => {
    navigate(`/student/topic/${topicId}`);
  };

  return (
    <StudentLayout>
      {/* Welcome Section */}
      <div className="mb-6 xs:mb-8 animate-fade-in">
        <h2 className="text-xl xs:text-2xl font-bold mb-1 xs:mb-2">
          {getTimeBasedGreeting()}, {profile?.full_name || 'תלמיד'}{' '}
          <span className="unicode-bidi-isolate">👋</span>
        </h2>
        <p className="text-sm xs:text-base text-muted-foreground">בחר נושא כדי להתחיל ללמוד</p>
      </div>

      {/* Topics Grid */}
      <div className="mb-6">
        <h3 className="text-base xs:text-lg font-semibold mb-3 xs:mb-4 text-foreground">אתגר המסלול</h3>
        
        {isLoading && (
          <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 xs:gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-[160px] xs:h-[200px] rounded-2xl" />
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-12 text-destructive">
            אירעה שגיאה בטעינת הנושאים
          </div>
        )}

        {topics && (
          <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 xs:gap-4">
            {topics.map((topic, index) => {
              const topicProgress = progressMap?.get(topic.id);
              return (
                <div 
                  key={topic.id} 
                  className="animate-slide-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <TopicCard
                    name={topic.name}
                    icon={topic.icon}
                    isEnabled={topic.is_enabled}
                    comingSoonText={topic.coming_soon_text}
                    progress={topicProgress ? {
                      percentage: topicProgress.percentage,
                      submittedQuestions: topicProgress.submittedQuestions,
                      totalQuestions: topicProgress.totalQuestions,
                      isComplete: topicProgress.isComplete,
                    } : undefined}
                    onClick={() => handleTopicClick(topic.id)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
