import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

interface ProvisionMemberPayload {
  email: string;
  temporaryPassword: string;
}

/**
 * B2B Campus Member Provisioning Edge Function.
 * Uses SUPABASE_SERVICE_ROLE_KEY strictly inside Supabase's Edge runtime
 * after verifying that the caller's JWT belongs to an authorized Educator
 * of the target member's institution. Keeps public D2C signups locked.
 */
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing Authorization header.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user: caller },
      error: authErr,
    } = await callerClient.auth.getUser();

    if (authErr || !caller) {
      return new Response(JSON.stringify({ error: 'Invalid session.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify caller is an enrolled educator via RLS
    const { data: educatorRow, error: edErr } = await callerClient
      .from('educators')
      .select('id, institution_id')
      .eq('auth_user_id', caller.id)
      .maybeSingle();

    if (edErr || !educatorRow) {
      return new Response(
        JSON.stringify({
          error: 'Only authorized campus educators can provision student accounts.',
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const body = (await req.json()) as ProvisionMemberPayload;
    const normalizedEmail = (body.email ?? '').trim().toLowerCase();
    if (!normalizedEmail || !body.temporaryPassword || body.temporaryPassword.length < 8) {
      return new Response(
        JSON.stringify({
          error: 'Valid campus email and temporaryPassword (8+ chars) required.',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Ensure student belongs to the educator's own institution before creating Auth user
    const { data: studentRow } = await adminClient
      .from('students')
      .select('id, institution_id, auth_user_id')
      .eq('institution_id', educatorRow.institution_id)
      .ilike('email', normalizedEmail)
      .maybeSingle();

    if (!studentRow) {
      return new Response(
        JSON.stringify({
          error: 'Student email is not enrolled in your institution roster.',
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (studentRow.auth_user_id) {
      return new Response(
        JSON.stringify({
          status: 'already_provisioned',
          student_id: studentRow.id,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: created, error: createErr } =
      await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password: body.temporaryPassword,
        email_confirm: true,
      });

    if (createErr || !created.user) {
      return new Response(
        JSON.stringify({ error: createErr?.message ?? 'Failed to create Auth user.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await adminClient
      .from('students')
      .update({ auth_user_id: created.user.id })
      .eq('id', studentRow.id);

    return new Response(
      JSON.stringify({
        status: 'provisioned',
        student_id: studentRow.id,
      }),
      {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
