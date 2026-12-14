import {createHash} from 'node:crypto';
export const FIRST_LAUNCH_NEON_SHA256='bbbcfcd52cbd9a72499db5429085e4e496965be250cf2be120cc40a27de58598';
export const hostDigest=name=>createHash('sha256').update(name).digest('hex');
export function assertFirstLaunchDbTarget(raw, expectedHostSha256=FIRST_LAUNCH_NEON_SHA256) {
  const nope=()=>{throw Error('PRODUCTION_DB_TARGET_NOT_VERIFIED');};
  if(!/^[a-f0-9]{64}$/.test(expectedHostSha256))nope();
  let actual;
  try{actual=new URL(raw)}catch{nope()}
  if(!['postgresql:','postgres:'].includes(actual.protocol)||!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(actual.hostname)||actual.hostname.includes('-pooler.')||hostDigest(actual.hostname)!==expectedHostSha256||
    (actual.port && actual.port!=='5432')||actual.username!=='vico_forum_migrator'||!actual.password||
    actual.pathname!=='/vico_forum'||actual.hash||
    [...actual.searchParams.keys()].some(key=>!['sslmode','channel_binding'].includes(key))||
    actual.searchParams.getAll('sslmode').length!==1||
    !['require','verify-full'].includes(actual.searchParams.get('sslmode')))nope();
}
if(process.argv[1]?.endsWith('/first-launch-db-target.mjs'))assertFirstLaunchDbTarget(process.env.DATABASE_URL);
