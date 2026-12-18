import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist');
createServer(async(req,res)=>{try {const path=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname)); if(!path.startsWith(root+sep))throw Error(); const body=await readFile(path);res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.png':'image/png','.ttf':'font/ttf','.js':'text/javascript; charset=utf-8','.css':'text/css'})[extname(path)]||'application/octet-stream');res.end(body);}catch{res.writeHead(404);res.end('Not found');}}).listen(5173,()=>console.log('http://localhost:5173'));
