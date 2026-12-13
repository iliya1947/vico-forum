import { PrivateDocument } from "../auth/private-document-view";
import { presentationOwner } from "../auth/private-document.server";
import {data,useLoaderData,type RouterContextProvider} from "react-router";
import {requireAdminForumAccess,adminBrowseQuery,adminObjectId,readAdminForum,adminPrivateHeaders} from "../admin/forum.server";
import {AdminCategoryView} from "../admin/forum";
import {AdminForumBrowseError} from "../admin/forum";
export {headers,meta} from "./admin";
export {adminCategoryAction as action} from "../admin/structure-actions.server";
export async function loader({request,params,context}:{request:Request;params:{locale?:string;categoryId?:string};context:RouterContextProvider}) {
  const access=await requireAdminForumAccess(context);
  const id=adminObjectId(params.categoryId);const query=adminBrowseQuery(request.url,true);
  const result=await readAdminForum(context,reader=>reader.readCategory(id,query));
  if(!result)throw new Response("Not found",{status:404,headers:adminPrivateHeaders});
  return data({owner:await presentationOwner(context,access.actorId,"admin-category",params,new URL(request.url).searchParams),locale:params.locale??"en",access,...result,query},{headers:adminPrivateHeaders});
}
export default function AdminCategoryRoute() {
  return <PrivateDocument kind="admin-category"><AdminCategoryRouteContent/></PrivateDocument>;
}
function AdminCategoryRouteContent(){return <AdminCategoryView {...useLoaderData<typeof loader>()}/>;}
export const ErrorBoundary=AdminForumBrowseError;
