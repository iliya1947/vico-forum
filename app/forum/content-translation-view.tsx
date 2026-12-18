import { useCommonTranslation } from "../localization/common-translation-context";

import type { ContentTranslationPresentation } from "../localization/content-translation-presentation";
import { ForumMarkdown } from "./markdown";

function TranslationProvenance({
  presentation,
}: {
  presentation: ContentTranslationPresentation;
}) {
  const { t } = useCommonTranslation();
  if (presentation.selected !== "translation" || !presentation.provenance) return null;

  return (
    <div className="translation-provenance">
      <span>
        {t(
          presentation.provenance.origin === "machine"
            ? "automaticTranslation"
            : "manualTranslation",
        )}
      </span>
      {presentation.provenance.attribution && (
        <span className="translation-attribution">
          {presentation.provenance.attribution}
        </span>
      )}
    </div>
  );
}

function OriginalDisclosure({
  presentation,
  markdown,
}: {
  presentation: ContentTranslationPresentation;
  markdown: boolean;
}) {
  const { t } = useCommonTranslation();
  if (presentation.selected !== "translation") return null;

  return (
    <details className="translation-original">
      <summary>
        <span className="translation-show-original">{t("showOriginal")}</span>
        <span className="translation-show-translation">{t("hideOriginal")}</span>
      </summary>
      <div
        lang={presentation.originalLocale}
        dir={presentation.originalDirection}
        className="translation-original-content"
      >
        {markdown
          ? <ForumMarkdown>{presentation.originalContent}</ForumMarkdown>
          : <p>{presentation.originalContent}</p>}
      </div>
    </details>
  );
}

export function TopicTitlePresentation({
  presentation,
  as: Heading = "h1",
}: {
  presentation: ContentTranslationPresentation;
  as?: "h1" | "h2";
}) {
  return (
    <>
      <Heading
        lang={presentation.contentLocale}
        dir={presentation.contentDirection}
      >
        {presentation.content}
      </Heading>
      <TranslationProvenance presentation={presentation} />
      <OriginalDisclosure presentation={presentation} markdown={false} />
    </>
  );
}

export function PostBodyContent({
  presentation,
}: {
  presentation: ContentTranslationPresentation;
}) {
  return (
    <div
      className="content-translation-body"
      lang={presentation.contentLocale}
      dir={presentation.contentDirection}
    >
      <ForumMarkdown>{presentation.content}</ForumMarkdown>
    </div>
  );
}

export function PostBodyTranslationControls({
  presentation,
}: {
  presentation: ContentTranslationPresentation;
}) {
  const { t } = useCommonTranslation();
  if (presentation.selected !== "translation") return null;

  return (
    <details className="topic-message-translation-controls">
      <summary className="topic-message-translation-summary">
        <span className="topic-message-translation-summary-copy">
          {presentation.provenance && (
            <span className="translation-provenance">
              <span>
                {t(
                  presentation.provenance.origin === "machine"
                    ? "automaticTranslation"
                    : "manualTranslation",
                )}
              </span>
              {presentation.provenance.attribution && (
                <span className="translation-attribution">
                  {presentation.provenance.attribution}
                </span>
              )}
            </span>
          )}
          <span className="topic-message-translation-toggle">
            <span className="translation-show-original">{t("showOriginal")}</span>
            <span className="translation-hide-original">{t("hideOriginal")}</span>
          </span>
        </span>
      </summary>
      <div
        lang={presentation.originalLocale}
        dir={presentation.originalDirection}
        data-original-message-body
        className="topic-message-translation-original-content"
      >
        <ForumMarkdown>{presentation.originalContent}</ForumMarkdown>
      </div>
    </details>
  );
}

export function PostBodyPresentation({
  presentation,
}: {
  presentation: ContentTranslationPresentation;
}) {
  return (
    <div className="content-translation-presentation">
      <PostBodyContent presentation={presentation} />
      <PostBodyTranslationControls presentation={presentation} />
    </div>
  );
}
