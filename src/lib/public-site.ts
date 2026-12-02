export function publicSiteOrigin(){
 if(process.env.VERCEL_ENV==='production'&&process.env.APP_ORIGIN){
  try{const url=new URL(process.env.APP_ORIGIN);if(url.protocol==='https:'&&url.pathname==='/'&&!url.search&&!url.hash)return url.origin;}catch{/* Use the deployment URL below if configuration is invalid. */}
 }
 if(process.env.VERCEL_URL)return `https://${process.env.VERCEL_URL}`;
 return 'http://localhost:3000';
}
