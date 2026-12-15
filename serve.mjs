import http from 'node:http';
import fs from 'node:fs/promises';
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webp:'image/webp'};
const root=new URL('./',import.meta.url);
const port=Number(process.env.PORT || 4187);
http.createServer(async(req,res)=>{
  const path=req.url.split('?')[0];
  const file=path==='/'?'index.html':path.slice(1);
  if(!/^(?:index\.html|[a-z-]+\.(?:css|js)|assets\/[a-z]+\.webp|vendor\/three\.[a-z]+\.min\.js)$/.test(file)){
    res.writeHead(404).end();return;
  }
  try{
    const data=await fs.readFile(new URL(file,root));
    res.writeHead(200,{'Content-Type':types[file.split('.').pop()], 'Cache-Control':'no-cache'}).end(data);
  }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log('NOT FOR SALE.  http://127.0.0.1:'+port));
