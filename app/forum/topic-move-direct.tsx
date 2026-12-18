import { useLoaderData, useParams } from "react-router";
import { useRef } from "react";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumShell } from "./ui";
import { TopicMoveDirectForm } from "./topic-move-control";
import { useHeaderAuthUser } from "../auth/auth-controls";
import type { loader } from "../routes/admin-topic-move";

/** Direct/hidden entry renders only F4 private location metadata, never public topic source. */
export default function TopicMoveRoute(){
  const context=useLoaderData<typeof loader>();
  const locale=useParams().locale??"en";
  const {t}=useCommonTranslation();
  const viewer=useHeaderAuthUser()?.id??null;
  const lifetime=useRef({snapshot:context,invalidated:false});
  if(lifetime.current.snapshot!==context)lifetime.current={snapshot:context,invalidated:false};
  if("operation" in context || viewer!==context.actorId)lifetime.current.invalidated=true;
  if(lifetime.current.invalidated || "operation" in context)return null;
  return <ForumShell locale={locale} variant="admin">
    <section className="admin-forum topic-move-private">
      <h1>{t("topicMoveTitle")}</h1>
      <TopicMoveDirectForm key={JSON.stringify([context.actorId,context.topicId])}
        locale={locale} context={context}/>
    </section>
  </ForumShell>;
}
