import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/assets',{recursive:true});
await build({entryPoints:['src/app.js'],bundle:true,format:'iife',outfile:'dist/app.js',minify:true,target:['chrome110','firefox115','safari16'],legalComments:'eof'});
for(const name of ['index.html','style.css'])await copyFile('src/'+name,'dist/'+name);
await copyFile('THIRD_PARTY_LICENSES/three/LICENSE', 'dist/three-LICENSE.txt');
await copyFile('assets/temple-stone.webp','dist/assets/temple-stone.webp');
await copyFile('assets/canopy-leaves.webp','dist/assets/canopy-leaves.webp');
console.log('Built standalone dist/index.html (no runtime CDN)');

for(let i=0;i<8;i++)await copyFile('assets/court-'+i+'.mp3','dist/assets/court-'+i+'.mp3');

// The two full films live in dist/assets. No mid-chapter clips are required.
await copyFile('CREDITS.md','dist/CREDITS.md');
