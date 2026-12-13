import { PrivateDocument } from "../auth/private-document-view";
import { presentationOwner } from "../auth/private-document.server";
import {data,useLoaderData,type RouterContextProvider} from "react-router";
import {requireAdminForumAccess,adminBrowseQuery,readAdminForum,adminPrivateHeaders} from "../admin/forum.server";
import {AdminForumView} from "../admin/forum";
import {AdminForumBrowseError} from "../admin/forum";
export {createCategoryAction as action} from "../admin/structure-actions.server";
export {headers,meta} from "./admin";
export async function loader({request,params,context}:{request:Request;params:{locale?:string};context:RouterContextProvider}) {
  const access=await requireAdminForumAccess(context);
  const query=adminBrowseQuery(request.url,true);
  const page=await readAdminForum(context,reader=>reader.listCategories(query));
  return data({owner:await presentationOwner(context,access.actorId,"admin-forum",params,new URL(request.url).searchParams),locale:params.locale??"en",access,page,query},{headers:adminPrivateHeaders});
}
export default function AdminForumRoute() {
  return <PrivateDocument kind="admin-forum"><AdminForumRouteContent/></PrivateDocument>;
}
function AdminForumRouteContent(){return <AdminForumView {...useLoaderData<typeof loader>()}/>;}
export const ErrorBoundary=AdminForumBrowseError;
