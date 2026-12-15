export const PUBLIC_FORUM_ORIGIN='https://vico-forum.iliya1947a.workers.dev';
// eslint-disable-next-line no-control-regex -- Reject all ASCII controls including DEL in protected inputs.
const nonblank=value=>typeof value==='string'&&value.trim().length>0&&!/[\u0000-\u001f\u007f]/.test(value);
export function assertProtectedAuthInputs(env) {
  if(env.BETTER_AUTH_URL!==PUBLIC_FORUM_ORIGIN||
     !nonblank(env.BETTER_AUTH_SECRET)||env.BETTER_AUTH_SECRET.length<32||
     !nonblank(env.GOOGLE_CLIENT_ID)||!nonblank(env.GOOGLE_CLIENT_SECRET))
    throw Error('PROTECTED_AUTH_INPUTS_NOT_READY');
}
