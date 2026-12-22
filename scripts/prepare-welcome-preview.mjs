// Create an isolated, loopback-only preview; private media is never copied to the repo.
// Usage: node scripts/prepare-welcome-preview.mjs recording.mp3 band-logo.webp "Artist" "Song"
import {mkdtemp,cp,mkdir,copyFile,writeFile,stat,rm} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {tmpdir} from 'node:os';
const [recording,logo,artist,title] = process.argv.slice(2);
const logoExt=extname(logo||'').toLowerCase();
if(!recording||extname(recording).toLowerCase()!=='.mp3'||!logo||!['.png','.jpg','.jpeg','.webp'].includes(logoExt)||!artist?.trim()||!title?.trim()) {
  console.error('Usage: node scripts/prepare-welcome-preview.mjs recording.mp3 logo.webp "Artist" "Song"');process.exit(2);
}
for (const file of [recording,logo]) if(!(await stat(file)).isFile()) throw new Error('Expected regular file');
const path=await mkdtemp(join(tmpdir(),'nyayas-private-welcome-'));
try{
  const dir=join(path,'public');
  await cp(resolve('public'),dir,{recursive:true});
  const dest=join(dir,'welcome','private');
  // Do not inherit private files from any source tree.
  await rm(dest,{recursive:true,force:true});
  await mkdir(dest,{recursive:true});
  await copyFile(recording, join(dest,'recording.mp3'));
  await copyFile(logo, join(dest,'artist-logo'+logoExt));
  await writeFile(join(dir,'welcome','runtime-config.mjs'), 'export default '+JSON.stringify({
    enabled:true, source:'/welcome/private/recording.mp3', logo:'/welcome/private/artist-logo'+logoExt,
    artist,title,credit:'Private preview — recording and artwork supplied for review only',
    loop:false,autoplay:false,links:[]
  })+';\n');
  console.log('Private preview created outside repository:',dir);
  console.log('Serve locally ONLY: python3 -m http.server 8080 --bind 127.0.0.1 --directory '+JSON.stringify(dir));
  console.log('Open http://127.0.0.1:8080/welcome/ and press Play. Stop server and remove '+JSON.stringify(path)+' after testing.');
}catch(err){await rm(path,{recursive:true,force:true});throw err;}
