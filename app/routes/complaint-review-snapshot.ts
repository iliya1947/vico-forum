import {readReviewSnapshot} from "../complaints/review-snapshot.server";
import {reviewHeaders} from "../complaints/review.server";

// A background read has the same admission, pagination, redaction and private
// cache contract as the document. It never renews a lease or sends a command.
export const headers=()=>reviewHeaders;
export async function loader(args:Parameters<typeof readReviewSnapshot>[0]){
 return Response.json(await readReviewSnapshot(args),{headers:reviewHeaders});
}
