import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, AlertTriangle, Ban, Trash2, Clock, User, Users, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useDangerousMessages } from '@/hooks/useDangerousMessages';
import { useChatBans } from '@/hooks/useChatBans';
import { useAuth } from '@/hooks/useAuth';
import { FloatingIconsBackground } from '@/components/FloatingIconsBackground';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function DangerousMessagesPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { messages, isLoading, deleteMessage, newMessagesCount } = useDangerousMessages();
  const { allBans, isLoadingBans, banUser, unbanUser } = useChatBans();

  const handleBanUser = (message: typeof messages[0]) => {
    banUser.mutate({
      userId: message.sender_id,
      classId: message.class_id,
      groupNumber: message.group_number,
      reason: `חסימה ידנית: ${message.block_reason || 'הודעה לא הולמת'}`,
    });
  };

  const handleUnbanUser = (banId: string) => {
    unbanUser.mutate(banId);
  };

  const handleDeleteMessage = (messageId: string) => {
    deleteMessage.mutate(messageId);
  };

  // Group messages by class
  const messagesByClass = messages.reduce((acc, msg) => {
    const key = msg.class_name || 'לא ידוע';
    if (!acc[key]) acc[key] = [];
    acc[key].push(msg);
    return acc;
  }, {} as Record<string, typeof messages>);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 relative" dir="rtl">
      <FloatingIconsBackground />
      
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
              <ArrowRight className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <h1 className="text-xl font-bold">הודעות מסוכנות</h1>
                <p className="text-sm text-muted-foreground">
                  ניהול הודעות חסומות וחסימות משתמשים
                </p>
              </div>
            </div>
            {newMessagesCount > 0 && (
              <Badge variant="destructive" className="mr-auto">
                {newMessagesCount} חדשות
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="messages" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="messages" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              הודעות חסומות
              {messages.length > 0 && (
                <Badge variant="secondary" className="mr-1">{messages.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="bans" className="gap-2">
              <Ban className="h-4 w-4" />
              משתמשים חסומים
              {allBans.length > 0 && (
                <Badge variant="secondary" className="mr-1">{allBans.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Blocked Messages Tab */}
          <TabsContent value="messages">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : messages.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">אין הודעות חסומות</h3>
                  <p className="text-muted-foreground">
                    כל ההודעות בצ׳אט הקבוצתי תקינות
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {Object.entries(messagesByClass).map(([className, classMessages]) => (
                  <Card key={className}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        {className}
                      </CardTitle>
                      <CardDescription>
                        {classMessages.length} הודעות חסומות
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="max-h-96 overflow-y-auto pr-2">
                        <div className="space-y-3">
                          {classMessages.map((msg) => (
                            <div 
                              key={msg.id} 
                              className="p-4 rounded-lg bg-destructive/5 border border-destructive/20"
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-2">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                    <span className="font-medium">{msg.sender_name}</span>
                                    <Badge variant="outline" className="text-xs">
                                      קבוצה {msg.group_number}
                                    </Badge>
                                  </div>
                                  <p className="text-sm bg-background/50 p-2 rounded border mb-2 break-words">
                                    {msg.message}
                                  </p>
                                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {format(new Date(msg.created_at), 'dd/MM/yyyy HH:mm', { locale: he })}
                                    </span>
                                    {msg.block_reason && (
                                      <span className="text-destructive">
                                        סיבה: {msg.block_reason}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button size="sm" variant="destructive">
                                        <Ban className="h-4 w-4 ml-1" />
                                        חסום
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent dir="rtl">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>חסימת משתמש</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          האם לחסום את {msg.sender_name} מהצ׳אט הקבוצתי?
                                          המשתמש לא יוכל לשלוח הודעות עד שיוסר החסימה.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter className="flex-row-reverse gap-2">
                                        <AlertDialogAction 
                                          onClick={() => handleBanUser(msg)}
                                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        >
                                          חסום
                                        </AlertDialogAction>
                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button size="sm" variant="outline">
                                        <Trash2 className="h-4 w-4 ml-1" />
                                        מחק
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent dir="rtl">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>מחיקת הודעה</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          האם למחוק את ההודעה הזו? פעולה זו לא ניתנת לביטול.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter className="flex-row-reverse gap-2">
                                        <AlertDialogAction onClick={() => handleDeleteMessage(msg.id)}>
                                          מחק
                                        </AlertDialogAction>
                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Banned Users Tab */}
          <TabsContent value="bans">
            {isLoadingBans ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : allBans.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Ban className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">אין משתמשים חסומים</h3>
                  <p className="text-muted-foreground">
                    כל המשתמשים יכולים לשלוח הודעות בצ׳אט
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Ban className="h-5 w-5" />
                    משתמשים חסומים
                  </CardTitle>
                  <CardDescription>
                    רשימת המשתמשים שלא יכולים לשלוח הודעות בצ׳אט
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {allBans.map((ban) => (
                      <div 
                        key={ban.id}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-full bg-destructive/10">
                            <User className="h-5 w-5 text-destructive" />
                          </div>
                          <div>
                            <p className="font-medium">{ban.user_name}</p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span>{ban.class_name}</span>
                              <span>•</span>
                              <span>קבוצה {ban.group_number}</span>
                              {ban.is_auto_ban && (
                                <>
                                  <span>•</span>
                                  <Badge variant="outline" className="text-xs">אוטומטי</Badge>
                                </>
                              )}
                            </div>
                            {ban.ban_reason && (
                              <p className="text-xs text-muted-foreground mt-1">
                                סיבה: {ban.ban_reason}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(ban.banned_at), 'dd/MM/yyyy', { locale: he })}
                          </span>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                שחרר חסימה
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent dir="rtl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>שחרור חסימה</AlertDialogTitle>
                                <AlertDialogDescription>
                                  האם לשחרר את החסימה של {ban.user_name}?
                                  המשתמש יוכל לשלוח הודעות שוב בצ׳אט הקבוצתי.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="flex-row-reverse gap-2">
                                <AlertDialogAction onClick={() => handleUnbanUser(ban.id)}>
                                  שחרר
                                </AlertDialogAction>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
