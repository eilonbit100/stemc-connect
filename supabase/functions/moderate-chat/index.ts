import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { message, class_id, group_number } = await req.json();

    if (!message || !class_id || group_number === undefined) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Call AI to check if message is appropriate
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const moderationPrompt = `אתה מנהל שיחה בקבוצת לימוד של תלמידים. עליך לבדוק אם ההודעה הבאה הולמת לשיחת קבוצה לימודית.

הודעות לא הולמות כוללות:
- קללות או שפה פוגענית
- התנהגות מבריינית או הטרדה
- תוכן לא הולם לגיל
- ספאם או תוכן לא רלוונטי
- שיתוף מידע אישי רגיש

ההודעה לבדיקה: "${message}"

החזר JSON בלבד בפורמט הבא (ללא טקסט נוסף):
{"approved": true/false, "reason": "סיבה קצרה אם נדחה"}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'אתה מנהל מודרציה לשיחות קבוצתיות של תלמידים. החזר תמיד JSON בלבד.' },
          { role: 'user', content: moderationPrompt }
        ],
      }),
    });

    if (!aiResponse.ok) {
      console.error('AI moderation failed:', await aiResponse.text());
      // If AI fails, allow message but log warning
      console.warn('AI moderation unavailable, allowing message');
    }

    let isApproved = true;
    let blockReason = null;

    if (aiResponse.ok) {
      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || '';
      console.log('AI moderation response:', content);

      try {
        // Extract JSON from response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const result = JSON.parse(jsonMatch[0]);
          isApproved = result.approved === true;
          blockReason = result.reason || null;
        }
      } catch (parseError) {
        console.error('Failed to parse AI response:', parseError);
        // If parsing fails, allow message
        isApproved = true;
      }
    }

    // Insert message to database with blocked status
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: insertedMessage, error: insertError } = await serviceClient
      .from('group_chat_messages')
      .insert({
        class_id,
        group_number,
        sender_id: user.id,
        message,
        is_blocked: !isApproved,
        block_reason: blockReason,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Insert error:', insertError);
      return new Response(JSON.stringify({ error: 'Failed to send message' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // If message was blocked, send notifications to teachers and admins
    if (!isApproved) {
      console.log('Message blocked, sending notifications...');
      
      // Get sender's name and profile info
      const { data: senderProfile } = await serviceClient
        .from('profiles')
        .select('full_name, group_number')
        .eq('user_id', user.id)
        .single();
      
      const senderName = senderProfile?.full_name || 'תלמיד';
      const groupNum = senderProfile?.group_number || group_number;
      
      // Get teachers of this class
      const { data: teacherClasses } = await serviceClient
        .from('teacher_classes')
        .select('teacher_id')
        .eq('class_id', class_id);
      
      const teacherIds = teacherClasses?.map(tc => tc.teacher_id) || [];
      
      // Get admins
      const { data: admins } = await serviceClient
        .from('profiles')
        .select('user_id')
        .eq('role', 'admin')
        .eq('is_active', true);
      
      const adminIds = admins?.map(a => a.user_id) || [];
      
      // Create notifications for teachers and admins
      const allRecipients = [...new Set([...teacherIds, ...adminIds])];
      
      if (allRecipients.length > 0) {
        const notifications = allRecipients.map(userId => ({
          user_id: userId,
          type: 'blocked_message',
          title: '⚠️ הודעה לא הולמת בצ\'אט קבוצתי',
          message: `${senderName} (קבוצה ${groupNum}) ניסה לשלוח: "${message.substring(0, 100)}${message.length > 100 ? '...' : ''}" - סיבה: ${blockReason || 'תוכן לא הולם'}`,
          related_id: insertedMessage.id,
        }));
        
        const { error: notifyError } = await serviceClient
          .from('notifications')
          .insert(notifications);
        
        if (notifyError) {
          console.error('Failed to send notifications:', notifyError);
        } else {
          console.log(`Sent ${notifications.length} notifications to teachers/admins`);
        }
      }
    }

    // Return different response for blocked messages
    if (!isApproved) {
      return new Response(JSON.stringify({
        success: false,
        approved: false,
        message: null,
        reason: 'ההודעה שלך נחסמה ונשלחה לטיפול המחנך. אנא שמור על שפה הולמת.',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      approved: true,
      message: insertedMessage,
      reason: null,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in moderate-chat:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
