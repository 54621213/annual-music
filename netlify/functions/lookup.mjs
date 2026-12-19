import lookup from '../../backend/api/lookup.mjs';

export const config = {path:'/api/lookup'};

// Use the same validation and catalog client on both platforms.
export default async function handler(request){
  const headers=new Headers();
  let body;
  const res={
    statusCode:200,
    setHeader(name,value){headers.set(name,value)},
    end(data){body=data}
  };
  await lookup({method:request.method,url:request.url,headers:{origin:request.headers.get('origin')}},res);
  const ttl=headers.get('Vercel-CDN-Cache-Control');
  if(ttl){
    headers.delete('Vercel-CDN-Cache-Control');
    headers.set('Netlify-CDN-Cache-Control','public, durable, '+ttl);
    headers.set('Netlify-Vary','query=q|id, header=Origin');
  }
  return new Response(body,{status:res.statusCode,headers});
}
