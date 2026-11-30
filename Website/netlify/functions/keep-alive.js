import { schedule } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const myHandler = async () => {
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase environment variables for keep-alive');
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Missing Supabase configuration' }),
    };
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { error } = await supabase
      .from('profiles')
      .select('id')
      .limit(1);

    if (error) throw error;

    console.log('Supabase ping successful');
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Keep-alive success' }),
    };
  } catch (err) {
    console.error('Supabase ping error:', err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};

export const handler = schedule('0 9 * * 1,4', myHandler);
