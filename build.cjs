// Run from the repository root with Node.js and esbuild available.
const fs=require('node:fs'),esbuild=require('esbuild')
const names=['cplusplus','python','sfml','git','cmake','cisco']
const paths=names.map(name=>Array.from(fs.readFileSync('assets/icons/'+name+'.svg','utf8').matchAll(/<path[^>]* d="([^"]+)"/g),m=>m[1]))
if(paths.some(p=>!p.length))throw Error('Missing icon paths')
esbuild.buildSync({
 stdin:{contents:`import './engine.js';const startMessage=self.onmessage;
 self.onmessage=event=>{
  if(event.data.canvas)event.data.paths=${JSON.stringify(paths)}
  startMessage(event)
 }`,resolveDir:process.cwd()},
 bundle:true,format:'iife',minify:true,outfile:'assets/renderer.js'
})
