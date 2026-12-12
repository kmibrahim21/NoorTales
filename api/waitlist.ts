import { createClient } from '@supabase/supabase-js';
import { readJsonBody, sanitizeText, sendJson, type ApiRequest, type ApiResponse } from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const email = sanitizeText(body?.email, 120);
    const childName = sanitizeText(body?.childName, 40) || 'Little Explorer';
    const theme = sanitizeText(body?.theme, 30) || 'space';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      sendJson(res, 400, { error: 'Please enter a valid email address.' });
      return;
    }

    const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim() || '';
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const { data, error } = await supabase
        .from('hardcover_waitlist')
        .insert({
          email,
          child_name: childName,
          theme,
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase waitlist insert error:', error.message);
        sendJson(res, 500, {
          error: 'Could not save your hardcover waitlist reservation right now. Please try again.',
        });
        return;
      }

      sendJson(res, 201, { entry: data });
      return;
    }

    const entry = {
      id: `hc_${Date.now().toString(36)}`,
      email,
      child_name: childName,
      theme,
      created_at: new Date().toISOString(),
    };
    sendJson(res, 201, { entry });
  } catch (error) {
    console.error('Waitlist route error:', error);
    sendJson(res, 500, { error: 'Unable to process waitlist request right now.' });
  }
}
