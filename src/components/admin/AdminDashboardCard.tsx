import { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';

interface AdminDashboardCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  to: string;
  disabled?: boolean;
  comingSoonText?: string;
  badge?: number;
}

export function AdminDashboardCard({
  title,
  description,
  icon: Icon,
  to,
  disabled = false,
  comingSoonText = 'בקרוב',
  badge,
}: AdminDashboardCardProps) {
  const content = (
    <div
      className={`
        relative overflow-hidden rounded-2xl p-4 sm:p-6 md:p-8 h-full
        bg-card border border-border
        transition-all duration-300
        ${disabled 
          ? 'opacity-60 cursor-not-allowed' 
          : 'hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30 hover:-translate-y-1 cursor-pointer'
        }
      `}
    >
      {/* Background gradient effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      
      {/* Coming soon badge */}
      {disabled && (
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 px-2 sm:px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs sm:text-sm font-medium">
          {comingSoonText}
        </div>
      )}

      {/* Notification badge */}
      {badge !== undefined && badge > 0 && (
        <Badge variant="destructive" className="absolute top-3 left-3 sm:top-4 sm:left-4">
          {badge}
        </Badge>
      )}

      {/* Icon */}
      <div className={`
        w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl mb-4 sm:mb-5 md:mb-6 flex items-center justify-center
        ${disabled ? 'bg-muted' : 'bg-primary/10'}
        transition-colors duration-300
      `}>
        <Icon className={`w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 ${disabled ? 'text-muted-foreground' : 'text-primary'}`} />
      </div>

      {/* Content */}
      <h3 className="text-base sm:text-lg md:text-xl font-bold text-foreground mb-1 sm:mb-2">{title}</h3>
      <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed line-clamp-2">{description}</p>
    </div>
  );

  if (disabled) {
    return <div className="group">{content}</div>;
  }

  return (
    <Link to={to} className="group block">
      {content}
    </Link>
  );
}
