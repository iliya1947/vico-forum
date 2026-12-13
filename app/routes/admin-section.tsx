import { PrivateDocument } from "../auth/private-document-view";
import { presentationOwner } from "../auth/private-document.server";
import {data,useLoaderData,type RouterContextProvider} from "react-router";
import {requireAdminForumAccess,adminBrowseQuery,adminObjectId,readAdminForum,adminPrivateHeaders} from "../admin/forum.server";
import {AdminSectionView} from "../admin/forum";
import {ForumRouteError} from "../forum/ui";
export {headers,meta} from "./admin";
export {adminSectionAction as action} from "../admin/structure-actions.server";
export async function loader({request,params,context}:{request:Request;params:{locale?:string;sectionId?:string};context:RouterContextProvider}) {
  const access=await requireAdminForumAccess(context);
  const id=adminObjectId(params.sectionId);const query=adminBrowseQuery(request.url);
  const result=await readAdminForum(context,reader=>reader.readSectionTopics(id,query));
  if(!result)throw new Response("Not found",{status:404,headers:adminPrivateHeaders});
  return data({owner:await presentationOwner(context,access.actorId,"admin-section",params,new URL(request.url).searchParams),locale:params.locale??"en",access,...result,query},{headers:adminPrivateHeaders});
}
export default function AdminSectionRoute() {
  return <PrivateDocument kind="admin-section"><AdminSectionRouteContent/></PrivateDocument>;
}
function AdminSectionRouteContent(){return <AdminSectionView {...useLoaderData<typeof loader>()}/>;}
export const ErrorBoundary=ForumRouteError;
