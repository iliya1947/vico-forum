import { useEffect, useRef, useState } from "react";
import { useFetcher, useMatches, useRevalidator } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { useHeaderAuthUser } from "../auth/auth-controls";
import { forumTopicPath } from "../forum/paths";
import type { SourceLocaleCorrectionMutationError } from "../forum/mutations.server";
import { VisibilityHideForm } from "./visibility-hide-form";

interface MessageQuickActionsProps {
  locale: string;
  topicId: string;
  postId: string;
  revisionId: string;
  sourceLocale: string;
  canCorrectAnySourceLocale: boolean;
  canCorrectOwnSourceLocale?: boolean;
  canReadPostHistory: boolean;
  canHideVisibility?: boolean;
  visibilityVersion?: number;
  actorId?: string | null;
}
type HistoryResponse = { operation: "postHistory"; postId: string; revisions: Array<{
  id: string; authorId: string; authorName: string; authorIdentityKind?: "deleted";
  originalContent: string; sourceLocale: string; createdAt: string;
}> } | { error: string };
type CorrectionResponse = {
  operation: "correctPostSourceLocale"; ok: true; actorId: string; topicId: string; postId: string; revisionId: string; changed: boolean;
} | { error: SourceLocaleCorrectionMutationError["error"] | "unexpected" };

function MessageActionsForActor(props: MessageQuickActionsProps & { actorId: string }) {
  const { locale, topicId, postId, revisionId, sourceLocale, actorId,
    canCorrectAnySourceLocale, canCorrectOwnSourceLocale, canReadPostHistory, canHideVisibility, visibilityVersion } = props;
  const { t } = useCommonTranslation();
  const correction = useFetcher<CorrectionResponse>();
  const history = useFetcher<HistoryResponse>();
  const revalidator = useRevalidator();
  const lastRefreshedConflict = useRef<unknown>(null);
  const lastRefreshedDenial = useRef<unknown>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const path = forumTopicPath(locale, topicId);
  const correctionScope = canCorrectAnySourceLocale ? "any" : canCorrectOwnSourceLocale ? "own" : null;
  const [submittedRevision, setSubmittedRevision] = useState<string | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const correctionResult = correction.state === "idle" ? correction.data : undefined;
  const correctionError = correctionResult && "error" in correctionResult ? correctionResult.error : undefined;
  const outcomeUnknown = correctionError === "unexpected" || correctionError === "unavailable";
  const matchingCorrection = receiptVisible && correctionResult && "ok" in correctionResult && correctionResult.operation === "correctPostSourceLocale"
    && correctionResult.actorId === actorId && correctionResult.topicId === topicId
    && correctionResult.postId === postId && correctionResult.revisionId === revisionId;

  // 409 does not revalidate framework loaders by default. Refresh the snapshot;
  // never replay a stale command.
  useEffect(() => {
    if (correctionError !== "conflict"
      || lastRefreshedConflict.current === correction.data) return;
    lastRefreshedConflict.current = correction.data;
    void revalidator.revalidate();
  }, [correctionError, correction.data, revalidator]);

  // A revoked capability also needs an explicit refresh: 401/403 actions do
  // not revalidate the protected loader automatically.
  useEffect(() => {
    const sourceDenied = correctionError === "forbidden" || correctionError === "unauthenticated";
    const historyDenied = history.state === "idle" && history.data && "error" in history.data &&
      (history.data.error === "forbidden" || history.data.error === "unauthenticated");
    const response = sourceDenied ? correction.data : historyDenied ? history.data : null;
    if (!response || lastRefreshedDenial.current === response) return;
    lastRefreshedDenial.current = response;
    void revalidator.revalidate();
  }, [correctionError, correction.data, history.state, history.data, revalidator]);

  function requestHistory() {
    if (history.state !== "idle") return;
    void history.submit(
      { intent: "readPostHistory", postId, editorActorId: actorId },
      { action: path, method: "post" },
    );
  }

  function toggleHistory() {
    if (history.state !== "idle") return;
    if (historyOpen) {
      setHistoryOpen(false);
      history.reset();
      return;
    }
    setHistoryOpen(true);
    requestHistory();
  }

  // The fetcher is bound to this actor, topic and post, not the revision visible when clicked.
  const historyResult = historyOpen && history.state === "idle" ? history.data : undefined;
  const historyRows = historyResult && "operation" in historyResult
    && historyResult.operation === "postHistory" && historyResult.postId === postId
    && historyResult.revisions.some(revision => revision.id === revisionId)
    ? historyResult.revisions : undefined;
  return <details className="message-admin-tools">
    <summary>{t("quickActions")}</summary>
    <div className="message-admin-panel">
      {canHideVisibility && typeof visibilityVersion==="number"
        && Number.isInteger(visibilityVersion) && visibilityVersion>=0
        && visibilityVersion<=2_147_483_647
        ? <VisibilityHideForm key={revisionId} locale={locale} topicId={topicId} postId={postId}
            actorId={actorId} revisionId={revisionId} visibilityVersion={visibilityVersion}/>
        : null}
      {correctionScope ? <div className="message-source-correction">
        <correction.Form method="post" action={path} className="source-locale-form" onSubmit={event => {
          if (event.defaultPrevented) return;
          if (outcomeUnknown || correction.state !== "idle" || revalidator.state !== "idle") { event.preventDefault(); return; }
          setSubmittedRevision(revisionId);
          setReceiptVisible(true);
        }}>
          <input type="hidden" name="intent" value="correctPostSourceLocale"/>
          <input type="hidden" name="inlineQuickAction" value="1"/>
          <input type="hidden" name="operationScope" value={correctionScope}/>
          <input type="hidden" name="editorActorId" value={actorId}/>
          <input type="hidden" name="postId" value={postId}/>
          <input type="hidden" name="expectedRevisionId" value={revisionId}/>
          <p>{t("sourceLocaleCurrent", { locale: sourceLocale })}</p>
          <label>{t("sourceLocaleCorrectionInput")}
            <input key={revisionId} name="sourceLocale" required
              readOnly={outcomeUnknown || correction.state !== "idle" || revalidator.state !== "idle"}
              onChange={() => setReceiptVisible(false)}
              defaultValue={sourceLocale === "und" ? "" : sourceLocale} autoComplete="off"/>
          </label>
          <button type="submit" disabled={outcomeUnknown || correction.state !== "idle" || revalidator.state !== "idle"}>{t("sourceLocaleCorrectionSubmit")}</button>
        </correction.Form>
        {matchingCorrection ? <p role="status">{t(correctionResult.changed
          ? "complaintReviewActionSaved" : "sourceLocaleCorrectionNoChange")}</p> : null}
        {outcomeUnknown ? <>
          <p role="alert">{t("structureActionUnconfirmed")}</p>
          <button type="button" disabled={revalidator.state !== "idle"} onClick={async () => {
            await revalidator.revalidate();
            correction.reset();
          }}>{t("measuresRefresh")}</button>
        </> : correctionError && (submittedRevision === revisionId || correctionError === "conflict")
          ? <p role="alert">{t(`sourceLocaleCorrectionError_${correctionError}`)}</p> : null}
      </div> : null}
      {canReadPostHistory ? <div className="message-history-action">
        <button type="button" onClick={toggleHistory} disabled={history.state !== "idle"}>
          {t("postHistory")}
        </button>
        {historyOpen ? <section className="topic-post-history" aria-label={t("postHistoryHeading")}>
          <h4>{t("postHistoryHeading")}</h4>
          {history.state !== "idle" ? <p role="status">{t("postHistoryLoading")}</p>
            : historyRows
              ? <ol>{historyRows.map((rev) => <li key={rev.id}>
                  <strong>{t("postRevisionBy", { author: rev.authorIdentityKind === "deleted" ? t("deletedUser") : rev.authorName,
                    date: new Date(rev.createdAt).toLocaleString(locale, { timeZone: "UTC", timeZoneName: "short" }) })}</strong>
                  <pre className="message-history-source" lang={rev.sourceLocale === "und" ? undefined : rev.sourceLocale}
                    dir="auto">{rev.originalContent}</pre>
                </li>)}</ol>
              : <><p role="alert">{t("postHistoryUnavailable")}</p>
                <button type="button" onClick={requestHistory}>{t("postHistoryRefresh")}</button></>}
        </section> : null}
      </div> : null}
    </div>
  </details>;
}

/** Changing actor, target or permission unmounts private fetchers and their responses. */
export function MessageQuickActions(props: MessageQuickActionsProps) {
  const headerActorId = useHeaderAuthUser()?.id ?? null;
  const loaderSnapshot = useMatches().at(-1)?.loaderData;
  // A stale loader cannot regain authority when its original viewer returns.
  const actorLifetime = useRef({ snapshot: loaderSnapshot, invalidated: false });
  if (actorLifetime.current.snapshot !== loaderSnapshot)
    actorLifetime.current = { snapshot: loaderSnapshot, invalidated: false };
  if (props.actorId && props.actorId !== headerActorId) actorLifetime.current.invalidated = true;
  if (actorLifetime.current.invalidated) return null;
  const actorId = props.actorId ?? headerActorId;
  const canHide = props.canHideVisibility && typeof props.visibilityVersion==="number"
    && Number.isInteger(props.visibilityVersion) && props.visibilityVersion>=0
    && props.visibilityVersion<=2_147_483_647;
  if (!actorId || (!props.canCorrectAnySourceLocale && !props.canCorrectOwnSourceLocale && !props.canReadPostHistory && !canHide)) return null;
  const key = JSON.stringify([
    actorId, props.topicId, props.postId, props.canCorrectAnySourceLocale, props.canCorrectOwnSourceLocale,
    props.canReadPostHistory, canHide, props.visibilityVersion,
  ]);
  return <MessageActionsForActor key={key} {...props} actorId={actorId}/>;
}
