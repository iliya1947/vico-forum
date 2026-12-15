import { verifyOnly } from "./clean-neon-bootstrap.mjs";
if (!(await verifyOnly())) process.exitCode = 1;
