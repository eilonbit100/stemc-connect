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
        relative overflow-hidden rounded-2xl p-5 xs:p-6 sm:p-8 h-full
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
        <div className="absolute top-3 left-3 xs:top-4 xs:left-4 px-2 xs:px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs xs:text-sm font-medium">
          {comingSoonText}
        </div>
      )}

      {/* Notification badge */}
      {badge !== undefined && badge > 0 && (
        <Badge variant="destructive" className="absolute top-3 left-3 xs:top-4 xs:left-4">
          {badge}
        </Badge>
      )}

      {/* Icon */}
      <div className={`
        w-12 h-12 xs:w-14 xs:h-14 sm:w-16 sm:h-16 rounded-xl mb-4 xs:mb-5 sm:mb-6 flex items-center justify-center
        ${disabled ? 'bg-muted' : 'bg-primary/10'}
        transition-colors duration-300
      `}>
        <Icon className={`w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 ${disabled ? 'text-muted-foreground' : 'text-primary'}`} />
      </div>

      {/* Content */}
      <h3 className="text-lg xs:text-xl font-bold text-foreground mb-1 xs:mb-2">{title}</h3>
      <p className="text-muted-foreground text-xs xs:text-sm leading-relaxed line-clamp-2">{description}</p>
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
