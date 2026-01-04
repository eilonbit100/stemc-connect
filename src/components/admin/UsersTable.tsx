import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Edit, Trash2, Eye, EyeOff } from 'lucide-react';

interface User {
  user_id: string;
  full_name: string | null;
  username?: string | null;
  email?: string;
  is_active: boolean;
  group_number?: number | null;
  initial_password?: string | null;
}

interface UsersTableProps {
  users: User[];
  showPassword?: boolean;
  showGroupNumber?: boolean;
  onToggleActive?: (userId: string, isActive: boolean) => void;
  onEdit?: (user: User) => void;
  onDelete?: (userId: string) => void;
  isLoading?: boolean;
}

export function UsersTable({
  users,
  showPassword = false,
  showGroupNumber = false,
  onToggleActive,
  onEdit,
  onDelete,
  isLoading = false,
}: UsersTableProps) {
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());

  const togglePasswordVisibility = (userId: string) => {
    setVisiblePasswords((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        אין משתמשים להצגה
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="text-right font-semibold">שם מלא</TableHead>
            <TableHead className="text-right font-semibold">שם משתמש</TableHead>
            {showGroupNumber && (
              <TableHead className="text-right font-semibold">קבוצה</TableHead>
            )}
            {showPassword && (
              <TableHead className="text-right font-semibold">סיסמה</TableHead>
            )}
            <TableHead className="text-right font-semibold">סטטוס</TableHead>
            <TableHead className="text-right font-semibold">פעולות</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.user_id} className="hover:bg-muted/30">
              <TableCell className="font-medium">
                {user.full_name || 'ללא שם'}
              </TableCell>
              <TableCell className="text-muted-foreground">
                <code className="text-sm bg-muted px-2 py-1 rounded" dir="ltr">
                  {user.username || '-'}
                </code>
              </TableCell>
              {showGroupNumber && (
                <TableCell>
                  {user.group_number ? (
                    <Badge variant="outline">{user.group_number}</Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
              )}
              {showPassword && (
                <TableCell>
                  {user.initial_password ? (
                    <div className="flex items-center gap-2">
                      <code className="text-sm bg-muted px-2 py-1 rounded">
                        {visiblePasswords.has(user.user_id)
                          ? user.initial_password
                          : '••••••••'}
                      </code>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => togglePasswordVisibility(user.user_id)}
                      >
                        {visiblePasswords.has(user.user_id) ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">לא זמינה</span>
                  )}
                </TableCell>
              )}
              <TableCell>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={user.is_active}
                    onCheckedChange={(checked) => onToggleActive?.(user.user_id, checked)}
                    className="data-[state=checked]:bg-success"
                  />
                  <span className={`text-sm ${user.is_active ? 'text-success' : 'text-muted-foreground'}`}>
                    {user.is_active ? 'פעיל' : 'מושבת'}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {onEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onEdit(user)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => onDelete(user.user_id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
