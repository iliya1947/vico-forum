# AP-10 — correction after verifying actual Worker composition

Exact product pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Earlier bounded source reports in U20–U23 proposed that calls to the authorization resolver imply raw RBAC-only behavior. Do **not** count those claims as confirmed defects.

The Worker stores an authorization capability wrapped with current administrative measure restrictions (`workers/app.ts:186-195`). `db/user-measure-admin-forum.ts:14-34,90-125` handles both has and resolve; active administrative restrictions are applied to relevant forum/admin/users/history/access permissions. Two U34 independent passes and root verified this composition. Seeing a raw repository projection in isolation is insufficient to determine loader behavior. Retain separate verified UI findings not dependent on this inference.

This is source evidence, not a runtime/security PASS. No actual accounts, data, production, bypass, probes, exploit reproduction, writes or CI. Any alternative runtime or independently claimed defect needs its own verified composition and approved bounded ordinary acceptance. Leave it OPEN rather than assume a failure or erase unrelated findings.
