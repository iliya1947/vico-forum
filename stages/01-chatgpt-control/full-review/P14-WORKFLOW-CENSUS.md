# P14 exact workflow baseline

Exact #399 da234a1461f83128f7df6f14dc0f0fc5fe7ba72f, merge base c49897181388b4a78f8e8248dc6508551df576c4, main a990bff7d1f41933733c8d6cbcee2d66f7286b6d. Parsed versioned YAML and frozen 128 changed paths, no matching logic run through GitHub or other CI. PR column counts source paths passing declared path patterns, not events/job-if or required checks. `main file` records whether accepted default branch snapshot has the path, not actual workflow enabled/available status.

| Workflow | Events | PR activity filter | Matching changed paths under PR path filter | Exists on main | Jobs |
|---|---|---|---:|---|---|
| `ap10-browser.yml` | pull_request, workflow_dispatch | labeled | 9 | yes | browser; history_browser; settings_browser; settings_administrator_browser |
| `auth-02b-browser.yml` | pull_request, workflow_dispatch | labeled | 51 | yes | verification_browser |
| `auth-05-browser.yml` | pull_request, workflow_dispatch | labeled | 51 | yes | anti_abuse_browser |
| `ci.yml` | pull_request, workflow_dispatch | labeled | 128 | yes | checks; database |
| `codex-service-channel-bridge.yml` | issue_comment | — | — | yes | append-codex-response |
| `forum-control-browser.yml` | pull_request, workflow_dispatch | labeled | 105 | no | local_oauth_browser |
| `forum-control-recovery.yml` | workflow_dispatch | — | — | no | recover |
| `forum-structure-f5-browser.yml` | pull_request, workflow_dispatch | labeled | 5 | yes | f5_connected |
| `manual-pr-test-controls.yml` | push, pull_request, workflow_dispatch | labeled | 128 | yes | ensure-labels; consume-label |
| `personal-filters-browser.yml` | pull_request, workflow_dispatch | labeled | 24 | yes | personal_filters_browser |
| `production-db-identity.yml` | workflow_dispatch | — | — | yes | verify |
| `production-db-migrate.yml` | workflow_dispatch | — | — | yes | migrate |
| `production-runtime-privileges.yml` | workflow_dispatch | — | — | yes | verify |
| `production-web-credential-bootstrap.yml` | workflow_dispatch | — | — | yes | one-shot-guard; bootstrap |
| `production-web-credential-input-validation.yml` | workflow_dispatch | — | — | yes | input-guard; validate |
| `production-web-credential-preflight-diagnostic.yml` | workflow_dispatch | — | — | yes | diagnostic |
| `production-web-credential-recovery-v2.yml` | workflow_dispatch | — | — | yes | one-shot-guard; recover |
| `production-web-credential-recovery.yml` | workflow_dispatch | — | — | yes | one-shot-guard; recover |
| `production-web-credential-rollback-probe.yml` | workflow_dispatch | — | — | yes | one-shot-guard; probe |
| `production-web-relation-provision.yml` | workflow_dispatch | — | — | yes | provision |
| `production-worker-rollout.yml` | workflow_dispatch | — | — | yes | guard; verify; rollout |
| `sa01-browser.yml` | pull_request, workflow_dispatch | labeled | 5 | yes | sa01_browser |
| `sa03-browser.yml` | pull_request, workflow_dispatch | labeled | 8 | yes | sa03_browser |
| `sa04-j12-browser.yml` | pull_request, workflow_dispatch | labeled | 7 | yes | lifecycle_browser |
| `sa04-k5-attachments-browser.yml` | pull_request, workflow_dispatch | labeled | 3 | yes | attachments_browser |
| `sa04-l3-authorization-browser.yml` | pull_request, workflow_dispatch | labeled | 3 | yes | authorization_browser |
| `sa04-m2-measures-browser.yml` | pull_request, workflow_dispatch | labeled | 6 | yes | measures_browser |
| `sa04-n-complaints-browser.yml` | pull_request, workflow_dispatch | labeled | 3 | yes | complaints_browser |
| `sa04-s-completion-browser.yml` | pull_request, workflow_dispatch | labeled | 6 | yes | completion_browser |
| `sa05-browser.yml` | pull_request, workflow_dispatch | labeled | 7 | yes | owner_deactivation_browser |
| `sa06-browser.yml` | pull_request, workflow_dispatch | labeled | 8 | yes | sa06_browser |
| `sa07-browser.yml` | pull_request, workflow_dispatch | labeled | 13 | yes | sa07_browser |
| `sa08-browser.yml` | pull_request, workflow_dispatch | labeled | 13 | yes | sa08_browser |
| `topic-bookmarks-browser.yml` | pull_request, workflow_dispatch | labeled | 24 | yes | bookmarks_browser |
| `topic-title-browser.yml` | pull_request, workflow_dispatch | labeled | 23 | yes | title_browser |
| `topic-watch-browser.yml` | pull_request, workflow_dispatch | labeled | 23 | yes | watch_browser |
| `ui-preview-pages.yml` | push, workflow_dispatch | — | — | yes | build; deploy |
