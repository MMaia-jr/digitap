import type { NextConfig } from 'next';
const config:NextConfig={
 poweredByHeader:false,
 outputFileTracingIncludes:{'/api/mcp':['./operations/connect-01/mcp-02/work-context.public.json','./operations/connect-01/mcp-02/engineering-context.public.json']},
 logging:{incomingRequests:false,fetches:{fullUrl:false}},
 async headers(){return [{source:'/:path*',headers:[
   {key:'Referrer-Policy',value:'same-origin'},
   {key:'X-Content-Type-Options',value:'nosniff'},
   {key:'X-Frame-Options',value:'DENY'},
   {key:'Cache-Control',value:'private, no-store, max-age=0'},
   {key:'X-Robots-Tag',value:'noindex, nofollow'},
 ]}];},
};
export default config;
