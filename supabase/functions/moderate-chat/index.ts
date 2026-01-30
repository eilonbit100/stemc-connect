import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Fallback blocked words list for when AI moderation is unavailable
const BLOCKED_WORDS = [
  // Hebrew (עברית)
  'כוס', 'זין', 'זונה', 'שרמוטה', 'מזדיין', 'חרא', 'תחתך', 'בן זונה', 'בת זונה',
  'אמאשך', 'מניאק', 'דפוק', 'מפגר', 'אידיוט', 'טמבל', 'חמור', 'מטומטם',
  'זיין', 'תזדיין', 'כוסית', 'זונות', 'מזדיינת',
  
  // English - Common profanity
  'fuck', 'fucking', 'fucked', 'fucker', 'fck', 'fuk',
  'shit', 'shitting', 'bullshit', 'sht',
  'bitch', 'bitches',
  'ass', 'asshole',
  'dick', 'dickhead',
  'pussy', 'puss',
  'whore', 'slut', 'skank',
  'bastard', 'cunt',
  'damn', 'dammit', 'goddamn',
  'crap', 'piss',
  
  // English - Slurs & offensive terms
  'idiot', 'stupid', 'retard', 'retarded', 'moron', 'dumb', 'dumbass',
  'loser', 'pathetic', 'worthless',
  'faggot', 'fag',
  'nigger', 'nigga',
  'kike', 'spic', 'chink', 'wetback',
  
  // English - Harassment
  'kill yourself', 'kys',
  'hate you', 'ugly', 'fatty',
  
  // Spanish - Profanity (ספרדית)
  'puta', 'puto', 'hijo de puta', 'hijueputa',
  'mierda', 'cagada', 'coño',
  'verga', 'polla', 'chingar', 'chingada',
  'pendejo', 'pendeja', 'cabron', 'cabrón',
  'joder', 'jodido', 'jodida',
  'culo', 'cagar',
  'marica', 'maricón', 'maricon',
  'gilipollas', 'imbécil', 'imbecil',
  'estúpido', 'estupido',
  'zorra', 'perra',
  'maldito', 'maldita',
  'carajo', 'cojones',
  'chinga tu madre', 'ctm',
  'concha', 'conchatumadre',
  'boludo', 'pelotudo',
  'culero', 'culera',
  'mamón', 'mamon',
  'pinche', 'güey', 'guey'
];

// Normalize text to catch leetspeak variations (f*ck, sh1t, @ss, etc.)
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3€]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[5\$]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[*]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Check if message contains blocked words using normalization and word boundaries
function containsBlockedWord(message: string): string | null {
  const normalizedMessage = normalizeText(message);
  
  for (const word of BLOCKED_WORDS) {
    const normalizedWord = normalizeText(word);
    // Use word boundary regex to avoid false positives (e.g., "class" containing "ass")
    // Match: start/end of string, whitespace, or non-letter characters
    const regex = new RegExp(`(^|\\s|[^a-zא-ת])${normalizedWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-zא-ת]|\\s|$)`, 'i');
    if (regex.test(normalizedMessage)) {
      return word;
    }
  }
  return null;
}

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

    // Validate message length to prevent spam
    const MAX_MESSAGE_LENGTH = 500;
    if (message.length > MAX_MESSAGE_LENGTH) {
      console.log(`Message too long: ${message.length} chars (max: ${MAX_MESSAGE_LENGTH})`);
      return new Response(JSON.stringify({
        success: false,
        approved: false,
        reason: `ההודעה ארוכה מדי (${message.length} תווים). מקסימום ${MAX_MESSAGE_LENGTH} תווים.`,
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Service client for database operations
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check if user is banned
    const { data: banData } = await serviceClient
      .from('chat_bans')
      .select('id')
      .eq('user_id', user.id)
      .eq('class_id', class_id)
      .eq('group_number', group_number)
      .is('unbanned_at', null)
      .limit(1);

    if (banData && banData.length > 0) {
      return new Response(JSON.stringify({
        success: false,
        approved: false,
        banned: true,
        reason: 'הגישה שלך לצ׳אט הוגבלה. פנה למחנך הכיתה.',
      }), {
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

    let isApproved = true;
    let blockReason = null;

    if (!aiResponse.ok) {
      console.error('AI moderation failed:', await aiResponse.text());
      console.warn('AI moderation unavailable, using fallback word filter');
      
      // Fallback: basic word filter when AI is unavailable
      const foundBlockedWord = containsBlockedWord(message);
      
      if (foundBlockedWord) {
        isApproved = false;
        blockReason = 'ההודעה נחסמה עקב שפה לא הולמת';
        console.log(`Message blocked by fallback filter: found "${foundBlockedWord}"`);
      } else {
        console.log('Message passed fallback filter');
      }
    } else {
      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || '';
      console.log('AI moderation response:', content);

      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const result = JSON.parse(jsonMatch[0]);
          isApproved = result.approved === true;
          blockReason = result.reason || null;
        }
      } catch (parseError) {
        console.error('Failed to parse AI response:', parseError);
        // On parse error, also use fallback filter
        const foundBlockedWord = containsBlockedWord(message);
        
        if (foundBlockedWord) {
          isApproved = false;
          blockReason = 'ההודעה נחסמה עקב שפה לא הולמת';
        }
      }
    }

    // Insert message to database with blocked status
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

    // If message was blocked, check for auto-ban and send notifications
    if (!isApproved) {
      console.log('Message blocked, checking for auto-ban...');
      
      // Count blocked messages from this user in the last 24 hours
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: blockedMessages } = await serviceClient
        .from('group_chat_messages')
        .select('id')
        .eq('sender_id', user.id)
        .eq('class_id', class_id)
        .eq('group_number', group_number)
        .eq('is_blocked', true)
        .gte('created_at', oneDayAgo);

      const blockedCount = blockedMessages?.length || 0;
      console.log(`User has ${blockedCount} blocked messages in last 24h`);

      // Auto-ban after 3 blocked messages
      let wasAutoBanned = false;
      if (blockedCount >= 3) {
        // Check if already banned
        const { data: existingBan } = await serviceClient
          .from('chat_bans')
          .select('id')
          .eq('user_id', user.id)
          .eq('class_id', class_id)
          .eq('group_number', group_number)
          .is('unbanned_at', null)
          .limit(1);

        if (!existingBan || existingBan.length === 0) {
          // Create auto-ban
          await serviceClient
            .from('chat_bans')
            .insert({
              user_id: user.id,
              class_id,
              group_number,
              ban_reason: `חסימה אוטומטית לאחר ${blockedCount} הודעות לא הולמות`,
              is_auto_ban: true,
            });

          console.log(`Auto-banned user ${user.id} after ${blockedCount} blocked messages`);
          wasAutoBanned = true;
        }
      }
      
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
        const notificationTitle = wasAutoBanned 
          ? '⚠️ תלמיד נחסם אוטומטית בצ\'אט'
          : '⚠️ הודעה לא הולמת בצ\'אט קבוצתי';
        
        const notificationMessage = wasAutoBanned
          ? `${senderName} נחסם אוטומטית לאחר ${blockedCount} הודעות לא הולמות בקבוצה ${groupNum}`
          : `${senderName} (קבוצה ${groupNum}) ניסה לשלוח: "${message.substring(0, 100)}${message.length > 100 ? '...' : ''}" - סיבה: ${blockReason || 'תוכן לא הולם'}`;
        
        const notifications = allRecipients.map(userId => ({
          user_id: userId,
          type: 'blocked_message',
          title: notificationTitle,
          message: notificationMessage,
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

      // Return response for blocked message
      return new Response(JSON.stringify({
        success: false,
        approved: false,
        message: null,
        reason: wasAutoBanned 
          ? 'הגישה שלך לצ׳אט הוגבלה לאחר שליחת הודעות לא הולמות. פנה למחנך הכיתה.'
          : 'ההודעה שלך נחסמה ונשלחה לטיפול המחנך. אנא שמור על שפה הולמת.',
        banned: wasAutoBanned,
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
