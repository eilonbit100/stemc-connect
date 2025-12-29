import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    // Create client with user's token to get their info
    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false }
      }
    );

    // Get the authenticated user
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    
    if (userError || !user) {
      console.error('Error getting user:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Bootstrap admin request from user:', user.id, user.email);

    // Check if ANY admin already exists
    const { data: existingAdmins, error: adminCheckError } = await supabaseAdmin
      .from('profiles')
      .select('id, user_id, full_name')
      .eq('role', 'admin')
      .eq('is_active', true);

    if (adminCheckError) {
      console.error('Error checking for admins:', adminCheckError);
      return new Response(
        JSON.stringify({ error: 'Database error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (existingAdmins && existingAdmins.length > 0) {
      console.log('Admin already exists, denying bootstrap');
      return new Response(
        JSON.stringify({ error: 'An admin already exists in the system' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // No admin exists - promote this user to admin
    console.log('No admin exists, promoting user to admin');

    // Check if user has a profile
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    const fullName = user.user_metadata?.full_name || user.email?.split('@')[0] || '';

    if (existingProfile) {
      // Update existing profile to admin
      const { error: updateError } = await supabaseAdmin
        .from('profiles')
        .update({ role: 'admin', is_active: true })
        .eq('user_id', user.id);

      if (updateError) {
        console.error('Error updating profile to admin:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to promote to admin' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      // Create new profile as admin
      const { error: insertError } = await supabaseAdmin
        .from('profiles')
        .insert({
          user_id: user.id,
          role: 'admin',
          is_active: true,
          full_name: fullName,
        });

      if (insertError) {
        console.error('Error creating admin profile:', insertError);
        return new Response(
          JSON.stringify({ error: 'Failed to create admin profile' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Update user_roles
    await supabaseAdmin
      .from('user_roles')
      .delete()
      .eq('user_id', user.id);

    const { error: roleError } = await supabaseAdmin
      .from('user_roles')
      .insert({
        user_id: user.id,
        role: 'admin',
      });

    if (roleError) {
      console.error('Error setting admin role:', roleError);
      // Don't fail - profile was updated
    }

    // Fetch the updated profile
    const { data: updatedProfile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    console.log('User promoted to admin successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        profile: updatedProfile,
        message: 'You are now the primary admin' 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
