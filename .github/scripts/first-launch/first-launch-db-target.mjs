export function assertFirstLaunchDbTarget(raw, approvedHost) {
  const nope=()=>{throw Error('PRODUCTION_DB_TARGET_NOT_VERIFIED');};
  if(!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(approvedHost??'')||approvedHost.includes('-pooler.'))nope();
  let actual;
  try{actual=new URL(raw)}catch{nope()}
  if(!['postgresql:','postgres:'].includes(actual.protocol)||actual.hostname!==approvedHost||
    (actual.port && actual.port!=='5432')||actual.username!=='vico_forum_migrator'||!actual.password||
    actual.pathname!=='/vico_forum'||actual.hash||
    [...actual.searchParams.keys()].some(key=>!['sslmode','channel_binding'].includes(key))||
    actual.searchParams.getAll('sslmode').length!==1||
    !['require','verify-full'].includes(actual.searchParams.get('sslmode')))nope();
}
if(process.argv[1]?.endsWith('/first-launch-db-target.mjs'))assertFirstLaunchDbTarget(process.env.DATABASE_URL,process.env.NEON_PRODUCTION_DIRECT_HOST);
