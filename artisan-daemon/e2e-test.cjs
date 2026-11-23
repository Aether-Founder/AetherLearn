// Temporary E2E test: upload -> queue -> daemon download+purge -> verify -> cleanup
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BUCKET = 'artisan-inbox';
const INBOX = path.join(__dirname, 'workspace', 'inbox');

async function main() {
  // Find a real user id (artisan_queue.user_id FK -> public.users)
  const { data: users, error: uErr } = await supabase.from('users').select('id').limit(1);
  if (uErr || !users?.length) throw new Error('No user found: ' + (uErr?.message || 'empty'));
  const userId = users[0].id;
  console.log('Using user:', userId);

  const stamp = Date.now();
  const fileName = `e2e-test-${stamp}.pdf`;
  const storagePath = `${userId}/${stamp}_${fileName}`;
  const content = `E2E test file ${stamp} - safe to delete`;

  // 1. Upload to storage
  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, Buffer.from(content), { contentType: 'application/pdf' });
  if (upErr) throw new Error('Upload failed: ' + upErr.message);
  console.log('1. Uploaded to storage:', storagePath);

  // 2. Insert queue row
  const { data: job, error: qErr } = await supabase
    .from('artisan_queue')
    .insert({
      user_id: userId,
      file_name: fileName,
      storage_path: storagePath,
      file_size_bytes: Buffer.byteLength(content),
      status: 'pending',
    })
    .select()
    .single();
  if (qErr) throw new Error('Queue insert failed: ' + qErr.message);
  console.log('2. Queue row created:', job.id);

  console.log('>>> Now start the daemon: npm start (or node dist/index.js start)');
  console.log('>>> Waiting for daemon to pick it up (polling every few seconds)...');

  const expectedLocal = path.join(INBOX, userId, path.basename(storagePath));
  const deadline = Date.now() + 120000;
  let done = false;

  while (Date.now() < deadline && !done) {
    await new Promise((r) => setTimeout(r, 3000));

    const { data: row } = await supabase
      .from('artisan_queue')
      .select('status, error_message')
      .eq('id', job.id)
      .single();

    const localExists = fs.existsSync(expectedLocal);
    const { data: storageList } = await supabase.storage.from(BUCKET).list(userId);
    const stillInStorage = (storageList || []).some((f) => f.name === path.basename(storagePath));

    console.log(`   status=${row?.status} local=${localExists} storage=${stillInStorage ? 'present' : 'purged'}`);

    if (row?.status === 'downloaded' && localExists && !stillInStorage) {
      done = true;
    } else if (row?.status === 'failed') {
      console.log('   FAILED:', row.error_message);
      break;
    }
  }

  // 3. Verify content
  if (done) {
    const disk = fs.readFileSync(expectedLocal, 'utf-8');
    console.log('3. VERIFIED: local file content matches:', disk === content);
  } else {
    console.log('3. NOT VERIFIED - daemon did not complete the job in time');
  }

  // 4. Cleanup test artifacts
  fs.rmSync(expectedLocal, { force: true });
  await supabase.from('artisan_queue').delete().eq('id', job.id);
  await supabase.storage.from(BUCKET).remove([storagePath]); // no-op if already purged
  console.log('4. Cleanup done (queue row deleted, local file removed, storage object removed)');
}

main().catch((e) => {
  console.error('E2E error:', e.message);
  process.exit(1);
});
