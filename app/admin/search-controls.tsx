import {useId,useState} from "react";
import {Form} from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import type {UiKey} from "../localization/catalog";

export const ADMIN_SEARCH_LIMIT=200;

export function adminSearchTooLong(value:string) {
  return Array.from(value).length>ADMIN_SEARCH_LIMIT;
}

export function AdminSearchLimit({id,tooLong}:{id:string;tooLong:boolean}) {
  const {t}=useCommonTranslation();
  return <p id={id} role={tooLong?"alert":undefined}>
    {t("adminSearchCharacterLimit",{max:ADMIN_SEARCH_LIMIT})}
  </p>;
}

export function AdminBrowseSearch({path,initialSearch,id,label,submitLabel}:{
  path:string;initialSearch:string;id:string;label:UiKey<"common">;submitLabel:UiKey<"common">;
}) {
  const {t}=useCommonTranslation();
  const hint=useId();
  const [search,setSearch]=useState(initialSearch);
  // List routes trim before counting; keep the original query for submission.
  const tooLong=adminSearchTooLong(search.trim());
  return <Form method="get" action={path} className="admin-forum-search" onSubmit={event=>{
    if(tooLong)event.preventDefault();
  }}>
    <label htmlFor={id}>{t(label)}</label>
    <div><input id={id} type="search" name="q" value={search}
      aria-describedby={hint} aria-invalid={tooLong||undefined}
      onChange={event=>setSearch(event.currentTarget.value)}/>
      <button type="submit" disabled={tooLong}>{t(submitLabel)}</button></div>
    <AdminSearchLimit id={hint} tooLong={tooLong}/>
  </Form>;
}
