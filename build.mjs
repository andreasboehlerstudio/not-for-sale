import fs from 'node:fs/promises';
import {dirname,resolve} from 'node:path/posix';

// Standalone browser build. Every ES module and image ships in this one file.
// No service worker, CDN, runtime fetch or server needed for the exhibition.
const load=path=>fs.readFile(new URL(path,import.meta.url));
const encode=(mime,buf)=>'data:'+mime+';base64,'+Buffer.from(buf).toString('base64');
const bundle={};
async function include(file){
  const key='exhibit/'+file;
  if(bundle[key])return;
  let source=(await load(file)).toString();
  const relative=/\bfrom\s*['"](\.\.?\/[^'"]+\.js)['"]/g;
  for(const [,dependency] of source.matchAll(relative)){
    const module=resolve('/',dirname(file),dependency).slice(1);
    await include(module);
    source=source.replaceAll(dependency,'exhibit/'+module);
  }
  for(const [path] of source.matchAll(/assets\/[a-z]+\.webp/g)){
    source=source.replaceAll(path,encode('image/webp',await load(path)));
  }
  bundle[key]=encode('text/javascript',source);
}
await include('main.js');
let html=(await load('index.html')).toString();
for(const [link,path] of html.matchAll(/<link rel="stylesheet" href="(.+?\.css)">/g)){
  const css=await load(path);
  html=html.replace(link,()=>'<style>'+css+'</style>');
}
const license=await load('vendor/LICENSE');
const tags='<script type="importmap">'+JSON.stringify({imports:bundle})+'</script>\n<script type="module">import "exhibit/main.js";</script>';
html=html.replace('<script type="module" src="main.js"></script>',()=>tags);
html=html.replace('</head>',()=>'<!-- Three.js\n'+license+'-->\n</head>');
await fs.mkdir(new URL('dist/',import.meta.url),{recursive:true});
await fs.writeFile(new URL('dist/NOT FOR SALE.html',import.meta.url),html);
// Publish the same bytes from main /docs on GitHub Pages.
await fs.mkdir(new URL('docs/',import.meta.url),{recursive:true});
await fs.writeFile(new URL('docs/index.html',import.meta.url),html);
console.log('dist/NOT FOR SALE.html', (Buffer.byteLength(html)/1e6).toFixed(2)+' MB', Object.keys(bundle).length+' modules');
