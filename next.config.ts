import type { NextConfig } from 'next';
const config:NextConfig={
 distDir:process.env.DIGITAP_MVP01==='1'?'.next-mvp01':'.next',
 poweredByHeader:false,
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
