import { createClient } from 'jsr:@supabase/supabase-js@2';
import { ASSESSMENT_ANSWER_KEY } from '../_shared/answerKey.ts';
import { corsHeaders } from '../_shared/cors.ts';

interface SubmitAssessmentPayload {
  topicId: string;
  answers: Record<string, number>;
}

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

    // Create user-scoped Supabase client forwarding the caller's JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const body = (await req.json()) as SubmitAssessmentPayload;
    const topicKey = ASSESSMENT_ANSWER_KEY[body.topicId];
    if (!topicKey || !body.answers || typeof body.answers !== 'object') {
      return new Response(
        JSON.stringify({ error: 'Invalid topicId or answers payload.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const questionIds = Object.keys(topicKey);
    let correctCount = 0;
    for (const qid of questionIds) {
      if (body.answers[qid] === topicKey[qid]) {
        correctCount += 1;
      }
    }

    // Persist via SECURITY DEFINER Postgres RPC enforcing prerequisites & non-downgrading mastery
    const { data, error } = await userClient.rpc('submit_topic_assessment', {
      p_topic_id: body.topicId,
      p_correct_count: correctCount,
      p_total_questions: questionIds.length,
    });

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
