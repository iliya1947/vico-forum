# U18a — not-fresh response leaves stale session controls actionable

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Real SettingsAccountRoute and React Router in local off-network Chromium 158; synthetic own session view, one deliberately mocked typed 403. No actual auth, session mutation or credentials.

Initially ready (current + two other fictional sessions). One ordinary revoke-one submission: buttons disabled pending. The mock returned not-fresh and displayed the instruction to sign out and sign back in. Router returned idle with no automatic loader GET, original three rows remained and all three revoke controls were enabled again. No success receipt. We did not press another control.

Control: fresh real loader GET using a now not-fresh synthetic read snapshot returns 200, shows the same instruction and no rows/control. This is stale UI after declared failed action, not a bypass or server-level proof. Sources settings-account.tsx:135,149,184–186,216–240. Digest 583582d4447d7700a9d5c8781be28dabd415434ace918efb13b3b05f59593050. Full auth, production, CI and product changes excluded.
