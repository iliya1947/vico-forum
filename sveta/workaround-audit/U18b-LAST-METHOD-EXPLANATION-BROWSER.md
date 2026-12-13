# U18b — only Google method: UI does not explain its prerequisite

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Real SettingsAccountRoute/AccountLifecycleView/CredentialCreationView SSR/hydration in local Chromium 158, fictional own ready snapshot showing Google as only sign-in method, no password. No actual account/session/auth/credentials/mail/Google/path calls or modifications.

After hydration, Disconnect Google and “Send a recovery link” are both enabled. “Add a password” is absent. One local mock correctly refuses Disconnect (409); visible feedback says only “The request could not be completed. Refresh the page and check your sign-in methods.” Nothing explains it is the last method or directs the user to add a password first. Google stays listed; no false saved indication, no GET, button enables again. First-password entry copy wrongly sounds like recovering an existing password; no password creation action was taken.

Contract docs/SETTINGS.md:302–304; source credential-creation-view.tsx:67–73 and account-security-view.tsx:43–45,69–79. Digest a2ac136d9d828825ef2f3cc553f0251a10832f887595c00bbbda6c75b679f71a. Defect is guidance/presentation, not failure of the server's last-method protection.
