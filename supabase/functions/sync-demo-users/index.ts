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

    // Get all credentials that have initial_password set (these are demo users)
    const { data: credentials, error: credsError } = await adminClient
      .from('user_credentials')
      .select('user_id, username, initial_password')
      .not('initial_password', 'is', null);

    if (credsError) {
      console.error('Error fetching credentials:', credsError);
      throw new Error(`Failed to fetch credentials: ${credsError.message}`);
    }

    // Get the corresponding profiles
    const userIds = credentials?.map(c => c.user_id) || [];
    const { data: profiles, error: profilesError } = await adminClient
      .from('profiles')
      .select('id, user_id, full_name, role, class_id, group_number')
      .in('user_id', userIds);

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      throw new Error(`Failed to fetch profiles: ${profilesError.message}`);
    }

    console.log(`Found ${credentials?.length || 0} users with initial_password`);

    if (!credentials || credentials.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No users with initial_password found', synced: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const results = {
      synced: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const cred of credentials) {
      const profile = profiles?.find(p => p.user_id === cred.user_id);
      if (!profile) {
        results.errors.push(`No profile found for user ${cred.user_id}`);
        continue;
      }
      
      // Generate email using profile id to ensure valid ASCII email
      const email = `user.${profile.id.slice(0, 8)}@school.local`;

      try {
        console.log(`Processing profile: ${profile.full_name} (${email})`);

        // Store profile and credential data before deletion
        const profileData = {
          full_name: profile.full_name,
          role: profile.role,
          class_id: profile.class_id,
          group_number: profile.group_number,
        };
        const credData = {
          username: cred.username,
          initial_password: cred.initial_password,
        };

        // Delete old credentials entry
        await adminClient
          .from('user_credentials')
          .delete()
          .eq('user_id', profile.user_id);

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
          password: credData.initial_password!,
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
          })
          .eq('user_id', newUser.user.id);

        if (updateProfileError) {
          console.error(`Error updating profile for ${email}:`, updateProfileError);
          results.errors.push(`${profile.full_name}: Failed to update profile - ${updateProfileError.message}`);
          continue;
        }

        // Create credentials entry for the new user
        const { error: insertCredsError } = await adminClient
          .from('user_credentials')
          .insert({
            user_id: newUser.user.id,
            username: credData.username,
            initial_password: credData.initial_password,
          });

        if (insertCredsError) {
          console.error(`Error creating credentials for ${email}:`, insertCredsError);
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
