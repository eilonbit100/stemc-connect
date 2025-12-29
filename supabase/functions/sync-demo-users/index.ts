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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Create admin client with service role key
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    console.log('Starting sync of demo users...');

    // Get all profiles that have initial_password set (these are demo users)
    const { data: profiles, error: profilesError } = await adminClient
      .from('profiles')
      .select('id, user_id, full_name, initial_password, role, class_id, group_number')
      .not('initial_password', 'is', null);

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      throw new Error(`Failed to fetch profiles: ${profilesError.message}`);
    }

    console.log(`Found ${profiles?.length || 0} profiles with initial_password`);

    if (!profiles || profiles.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No profiles with initial_password found', synced: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const results = {
      synced: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const profile of profiles) {
      // Generate email using profile id to ensure valid ASCII email
      const email = `user.${profile.id.slice(0, 8)}@school.local`;

      try {
        console.log(`Processing profile: ${profile.full_name} (${email})`);

        // Store profile data before deletion
        const profileData = {
          full_name: profile.full_name,
          role: profile.role,
          class_id: profile.class_id,
          group_number: profile.group_number,
          initial_password: profile.initial_password,
        };

        // Delete the old profile first (this will allow the trigger to create a new one)
        const { error: deleteProfileError } = await adminClient
          .from('profiles')
          .delete()
          .eq('id', profile.id);

        if (deleteProfileError) {
          console.error(`Error deleting old profile for ${email}:`, deleteProfileError);
          results.errors.push(`${profile.full_name}: Failed to delete old profile - ${deleteProfileError.message}`);
          continue;
        }

        // Delete old user_roles entry
        await adminClient
          .from('user_roles')
          .delete()
          .eq('user_id', profile.user_id);

        // Delete old teacher_classes entries if teacher
        if (profile.role === 'teacher') {
          await adminClient
            .from('teacher_classes')
            .delete()
            .eq('teacher_id', profile.user_id);
        }

        // Create auth user - this will trigger handle_new_user which creates a new profile
        const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
          email,
          password: profileData.initial_password!,
          email_confirm: true,
          user_metadata: {
            full_name: profileData.full_name,
          },
        });

        if (createError) {
          console.error(`Error creating user ${email}:`, createError);
          results.errors.push(`${profile.full_name}: ${createError.message}`);
          continue;
        }

        if (!newUser.user) {
          results.errors.push(`${profile.full_name}: No user returned from creation`);
          continue;
        }

        console.log(`Created auth user: ${newUser.user.id}`);

        // Now update the auto-created profile with the original data
        const { error: updateProfileError } = await adminClient
          .from('profiles')
          .update({
            full_name: profileData.full_name,
            role: profileData.role,
            class_id: profileData.class_id,
            group_number: profileData.group_number,
            initial_password: profileData.initial_password,
          })
          .eq('user_id', newUser.user.id);

        if (updateProfileError) {
          console.error(`Error updating profile for ${email}:`, updateProfileError);
          results.errors.push(`${profile.full_name}: Failed to update profile - ${updateProfileError.message}`);
          continue;
        }

        // Update user_roles with correct role
        const { error: updateRoleError } = await adminClient
          .from('user_roles')
          .update({ role: profileData.role })
          .eq('user_id', newUser.user.id);

        if (updateRoleError) {
          console.error(`Error updating role for ${email}:`, updateRoleError);
        }

        // Re-create teacher_classes if teacher
        if (profileData.role === 'teacher' && profileData.class_id) {
          const { error: teacherClassError } = await adminClient
            .from('teacher_classes')
            .insert({
              teacher_id: newUser.user.id,
              class_id: profileData.class_id,
            });

          if (teacherClassError) {
            console.error(`Error creating teacher_class for ${email}:`, teacherClassError);
          }
        }

        results.synced++;
        console.log(`Successfully synced: ${profile.full_name} -> ${email}`);

      } catch (err) {
        console.error(`Unexpected error for profile ${profile.id}:`, err);
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        results.errors.push(`${profile.full_name || profile.id}: ${errorMessage}`);
      }
    }

    console.log('Sync completed:', results);

    return new Response(
      JSON.stringify({
        message: 'Sync completed',
        ...results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Sync error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
