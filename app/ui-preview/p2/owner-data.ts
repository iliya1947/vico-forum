import expectedManifest from "../../../.github/production-schema-manifest.json";
import { DATA_COUNT_GROUPS, DATA_LOCALIZATION_COUNTS, DATA_COMPATIBILITY_COLUMNS, DATA_LOCALIZATION_COMPATIBILITY_COLUMNS,
  type DataCheck, type DataValues, type DataCurrentMonitor } from "../../../db/owner-data-catalog";
import type { OwnerDataMonitoring } from "../../../db/hyperdrive-owner-data";
import type { P2ForumState } from "./forum-state";
import type { P2SettingsState } from "./settings-state";
import type { P2AuthRuntime } from "./session-context";
import type { createP2AuthorizationState } from "./authorization-read";
import type { createP2MeasureState } from "./measure-state";
import type { createP2ComplaintsState } from "./complaints-state";
import type { createP2LocalizationState } from "./localization-state";
import type { P2OwnerHistory } from "./owner-history";
import { exactTime } from "./owner-history";

const count = (rows: readonly unknown[]) => String(rows.length);
export function createP2OwnerData(forum: P2ForumState, settings: P2SettingsState,runtime: P2AuthRuntime,
  authorization: ReturnType<typeof createP2AuthorizationState>, measures: ReturnType<typeof createP2MeasureState>,
  complaints: ReturnType<typeof createP2ComplaintsState>, localization: ReturnType<typeof createP2LocalizationState>, history: P2OwnerHistory): OwnerDataMonitoring {
  return {
    async readCurrent() {
      const at = forum.clock().toISOString(), now = new Date(at);
      const users = runtime.previewAccounts(), sessions = runtime.previewSessions(), auth = authorization.read();
      const measure = measures.monitoring(), complaint = complaints.monitoring(), files = forum.attachments.monitoring();
      const revisions = [...forum.revisions.values()], topics = [...forum.topics.values()], posts = [...forum.posts.values()];
      const {domains} = forum.baseline, facts = history.entries(), translation = localization.monitoring();
      const ownerFacts = facts.filter(row => ["account-event","system-event","auth-event","operational-event"].includes(row.origin));
      const relations: DataValues = {
        user:count(users),account:String(users.reduce((sum,row) => sum+row.methods.length,0)),session:count(sessions),
        authz_roles:count(auth.roles),authz_role_permissions:String(auth.roles.reduce((sum,row) => sum+row.grants.length,0)),
        authz_user_roles:count(auth.assignments),authz_user_permission_overrides:count(auth.overrides.filter(row => row.effect !== "inherit")),
        forum_registration_settings:"1",forum_categories:count(forum.categories),forum_sections:count(forum.sections),
        forum_topics:count(topics),forum_posts:count(posts),forum_topic_title_revisions:count(revisions.filter(row => row.kind === "topic-title")),
        forum_post_revisions:count(revisions.filter(row => row.kind === "post-body")),forum_profiles:String(forum.profiles.size),
        forum_topic_tags:String(topics.reduce((sum,row) => sum+row.tags.length,0)),forum_tags:String(forum.tags.size),
        forum_topic_pins:count(topics.filter(row => row.isPinned)),forum_topic_read_states:count(forum.readStates),
        forum_online_presence:count(settings.readPresence()),forum_complaint_targets:String(new Set(complaint.cases.map(row => row.targetId)).size),
        forum_complaint_activity:count(complaint.activity),forum_complaint_priority_settings:"1",forum_complaint_cases:count(complaint.cases),
        forum_complaints:count(complaint.reports),forum_complaint_decisions:count(complaint.decisions),forum_complaint_notes:count(complaint.notes),
        forum_complaint_events:count(complaint.events),forum_complaint_appeals:count(complaint.appeals),forum_help_signals:String(forum.signals.size),
        forum_help_duplicate_relationships:null,forum_help_duplicate_appeals:null,user_measures:count(measure.rows),
        user_measure_restrictions:String(measure.rows.reduce((sum,row) => sum+row.restrictions.length,0)),user_measure_appeals:count(measure.appealRows),
        forum_reply_notifications:String(forum.notifications.size),forum_attachment_draft_contexts:null,forum_attachments:count(files.assets),
        forum_attachment_draft_refs:String(files.drafts.reduce((sum,row) => sum+row.ids.size,0)),
        forum_post_attachments:String(files.published.reduce((sum,row) => sum+row.size,0)),
        forum_complaint_evidence_attachments:count(complaint.evidence),forum_attachment_upload_objects:count(files.journal),forum_attachment_sweep:null,
        // The UI status overlay is not a durable queue task or generation head.
        translation_tasks:null,translation_task_generation_heads:null,content_topic_title_translation_tasks:null,content_post_body_translation_tasks:null,
        forum_topic_title_translations:count(domains.contentTranslations.filter(row => row.contentType === "topic-title")),
        forum_post_body_translations:count(domains.contentTranslations.filter(row => row.contentType === "post-body")),
        content_translation_request_budget_counters:"0",owner_events:count(ownerFacts),owner_monitor_observations:"0",owner_attempt_patterns:"0",
        owner_attempt_telemetry_state:"0",admin_history:count(forum.history),forum_attachment_security_events:count(files.securityEvents),
        locales:count(domains.locales.filter(row => row.tag !== "en")),ui_translations:count(domains.uiTranslations),ui_translation_bundles:null,
      };
      const measured = (id:string,source:DataCheck["source"],values:DataValues): DataCheck => ({
        id,source,observedAt:at,status:"measured",code:"none",values,
      });
      const unchecked = (id:string,source:DataCheck["source"]): DataCheck => ({
        id,source,observedAt:at,status:"unchecked",code:"none",values:{},
      });
      const unavailable = (id:string,source:DataCheck["source"]): DataCheck => ({
        id,source,observedAt:at,status:"unavailable",code:"dependency-unavailable",values:{},
      });
      const application = Object.entries(DATA_COUNT_GROUPS).map(([group,keys]) => measured("counts."+group,"web-database",
        Object.fromEntries(keys.map(key => [key,relations[key] ?? null]))));
      application.push(translation.scenario === "registry-unavailable" || translation.scenario === "ui-storage-unavailable"
        ? unavailable("counts.localization","localization-database")
        : measured("counts.localization","localization-database",Object.fromEntries(DATA_LOCALIZATION_COUNTS.map(key => [key,relations[key] ?? null]))));
      application.push(measured("relationships","web-database",{
        topicCurrentTitle:count(topics.filter(row => !revisions.some(rev => rev.id === row.titleRevisionId && rev.contentId === row.id && rev.kind === "topic-title"))),
        postCurrentBody:count(posts.filter(row => !revisions.some(rev => rev.id === row.bodyRevisionId && rev.contentId === row.id && rev.kind === "post-body"))),
        postTopic:count(posts.filter(row => !forum.topics.has(row.topicId))),
        notificationPost:count([...forum.notifications.values()].filter(row => (row.kind === "reply" || row.kind === "mention") && (!row.postId || forum.posts.get(row.postId)?.topicId !== row.topicId))),
        notificationDecision:count([...forum.notifications.values()].filter(row => row.kind === "complaint-decision" && !complaint.decisions.some(decision => decision.caseId === row.caseId))),
        notificationAppeal:count([...forum.notifications.values()].filter(row => row.kind === "complaint-appeal-result" && !complaint.appeals.some(appeal => appeal.id === row.appealId))),
        notificationKind:"0",attachmentPublication:null,attachmentDraft:null,attachmentEvidence:null,
      }));
      const compatibility = [
        ...["server",...Object.keys(DATA_COMPATIBILITY_COLUMNS)].map(id => unchecked(id,"web-database")),
        ...["server",...Object.keys(DATA_LOCALIZATION_COMPATIBILITY_COLUMNS)].map(id => unchecked(id,"localization-database")),
      ];
      const retained = (id:string, dates: readonly string[]) => {
        const sorted = dates.map(exactTime).sort();
        return measured(id,"web-database",{rows:String(sorted.length),first:sorted[0]??null,last:sorted.at(-1)??null,unprovenTime:"0"});
      };
      const lifecycle = users.filter(row => row.state.status === "deactivated");
      const signals = [...forum.signals.values()];
      const retention: DataCheck[] = [
        retained("ownerEvents",ownerFacts.map(row=>row.occurredAt)),retained("observations",[]),
        retained("administration",forum.history.map(row=>row.at)),retained("attachmentEvidenceSource",files.securityEvents.map(row=>row.createdAt.toISOString())),
        retained("attemptPatterns",[]),retained("attemptState",[]),
        retained("titleRevisions",revisions.filter(row=>row.kind==="topic-title").map(row=>row.createdAt.toISOString())),
        retained("postRevisions",revisions.filter(row=>row.kind==="post-body").map(row=>row.createdAt.toISOString())),
        retained("complaintEvents",complaint.events.map(row=>row.createdAt.toISOString())),
        retained("helpSignals",signals.map(row=>row.createdAt.toISOString())),
        retained("measureAppeals",measure.appealRows.map(row=>row.createdAt)),
        retained("notifications",[...forum.notifications.values()].map(row=>row.createdAt.toISOString())),
        measured("terminalCoverage","web-database",{
          helpTerminalTime:count(signals.filter(row => ["withdrawn","superseded"].includes(row.status) && (!row.resolvedAt || row.resolvedAt < row.createdAt))),
          mootTerminalTime:history.coverage()[0]!.count,
          notificationReadTime:count([...forum.notifications.values()].filter(row => row.readAt && row.readAt < row.createdAt)),
          complaintTerminalTime:count(complaint.appeals.filter(row=>row.status!=="pending"&&(!row.resolvedAt||row.resolvedAt<row.createdAt))),
          helpHumanAttribution:count(signals.filter(row=>["accepted","rejected"].includes(row.status)&&!row.resolvedByUserId)),
          measureHumanAttribution:null,
          complaintHumanAttribution:count(complaint.appeals.filter(row=>row.status!=="pending"&&!row.reviewerId)),
        }),
        measured("sampleSchemas","web-database",{distinctVersions:"0",versions:"",versionsComplete:true}),
        unchecked("factSchemas","web-database"),
        measured("lifecycle","web-database",{deactivated:count(lifecycle),minimumBoundaryFuture:count(lifecycle.filter(row=>row.state.status==="deactivated"&&row.state.retainAtLeastUntil>now)),
          minimumBoundaryReached:count(lifecycle.filter(row=>row.state.status==="deactivated"&&row.state.retainAtLeastUntil<=now)),invalidTuple:"0"}),
      ];
      const monitor = (key:DataCurrentMonitor["key"], checks:DataCheck[]):DataCurrentMonitor => ({
        key,schemaVersion:1,source:"database",quality:"measured",observedAt:at,checks,recording:"unavailable",coverageFrom:null,lastObservedAt:null,
        values:{checks:checks.length,successful:checks.filter(row=>row.status==="measured"||row.status==="compatible").length,
          incompatible:checks.filter(row=>row.status==="incompatible").length,unavailable:checks.filter(row=>row.status==="unavailable").length},
      });
      return {monitors:[monitor("data.application",application),monitor("data.compatibility",compatibility),monitor("data.retention",retention)],
        compiledExpectedMigration:expectedManifest.targetMigration,deployedMigration:"unchecked"};
    },
  };
}
