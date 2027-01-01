import { createClient } from 
'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://zatzyyxdqlhonkwwobos.supabase.co';

const SUPABASE_KEY = 'sb_publishable_J_J6Zr0_glHEW3YaOqgf1Q_sx64nFUQ';

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);