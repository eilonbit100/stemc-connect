import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify the request is from an authenticated admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'לא נמצא טוקן הזדהות - נסה להתחבר מחדש' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Create client with user's token to verify they're an admin
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user: requestingUser }, error: userError } = await userClient.auth.getUser();
    if (userError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: 'אין הרשאה - נסה להתחבר מחדש' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create admin client to check role and create user
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Check if requesting user is an admin
    const { data: roleData, error: roleError } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .single();

    if (roleError || roleData?.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'רק מנהלים יכולים ליצור משתמשים' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const { username, password, fullName, role, classId, groupNumber } = await req.json();

    // Validate input
    if (!username || !password || !fullName) {
      return new Response(
        JSON.stringify({ error: 'חסרים שדות חובה: שם משתמש, סיסמה, שם מלא' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate username format (lowercase letters, numbers, dots only)
    const usernameRegex = /^[a-z0-9.]+$/;
    if (!usernameRegex.test(username)) {
      return new Response(
        JSON.stringify({ error: 'שם משתמש יכול להכיל רק אותיות אנגליות קטנות, מספרים ונקודות' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if username already exists in user_credentials table
    const { data: existingUser, error: existingError } = await adminClient
      .from('user_credentials')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (existingUser) {
      return new Response(
        JSON.stringify({ error: 'שם המשתמש כבר קיים במערכת' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (password.length < 6) {
      return new Response(
        JSON.stringify({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const validRoles = ['admin', 'teacher', 'student'];
    if (role && !validRoles.includes(role)) {
      return new Response(
        JSON.stringify({ error: 'תפקיד לא תקין - בחר תלמיד, מורה או מנהל' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate internal email from username
    const internalEmail = `${username}@school.local`;

    // Create the user using admin API
    const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
      email: internalEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, username }
    });

    if (createError) {
      console.error('Create user error:', createError);
      if (createError.message.includes('already been registered')) {
        return new Response(
          JSON.stringify({ error: 'שם המשתמש כבר קיים במערכת' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ error: 'נכשל ביצירת המשתמש: ' + createError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!newUser.user) {
      return new Response(
        JSON.stringify({ error: 'נכשל ביצירת המשתמש - נסה שוב' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update profile with role, class, and group (credentials are stored separately)
    const updateData: Record<string, unknown> = {};
    if (role && role !== 'student') {
      updateData.role = role;
    }
    if (classId) {
      updateData.class_id = classId;
    }
    if (groupNumber !== undefined && groupNumber !== null) {
      updateData.group_number = groupNumber;
    }

    if (Object.keys(updateData).length > 0) {
      const { error: profileError } = await adminClient
        .from('profiles')
        .update(updateData)
        .eq('user_id', newUser.user.id);

      if (profileError) {
        console.error('Update profile error:', profileError);
      }
    }

    // Store credentials in separate admin-only table
    const { error: credsError } = await adminClient
      .from('user_credentials')
      .insert({
        user_id: newUser.user.id,
        username,
        initial_password: password,
      });

    if (credsError) {
      console.error('Insert credentials error:', credsError);
    }

    // Update user_roles if not student
    if (role && role !== 'student') {
      const { error: rolesError } = await adminClient
        .from('user_roles')
        .update({ role })
        .eq('user_id', newUser.user.id);

      if (rolesError) {
        console.error('Update roles error:', rolesError);
      }
    }

    // If teacher, assign to classes if provided
    if (role === 'teacher' && classId) {
      await adminClient
        .from('teacher_classes')
        .insert({ teacher_id: newUser.user.id, class_id: classId });
    }

    console.log(`User created successfully: ${username} (${newUser.user.id})`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        user: { 
          id: newUser.user.id, 
          username: username 
        } 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'שגיאת שרת פנימית - נסה שוב מאוחר יותר' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
