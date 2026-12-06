import { useLoaderData, type RouterContextProvider } from "react-router";
import { loadSa02CurrentArea } from "../super-admin/current-loader.server";
import { SuperAdminSa02Current } from "../super-admin/current-route";
import { ForumRouteError, PrivateForumSnapshotUnavailable } from "../forum/ui";
import { usePrivateViewerSnapshot } from "../auth/auth-controls";
export {headers,meta} from "./super-admin";
export function loader(args:{request:Request;params:{locale?:string};context:RouterContextProvider}){
  return loadSa02CurrentArea(args,"accounts");
}
export default function SuperAdminAccountsRoute(){
  const data = useLoaderData<typeof loader>();
  if (!usePrivateViewerSnapshot(data, data.viewerId)) return <PrivateForumSnapshotUnavailable />;
  return <SuperAdminSa02Current locale={data.locale} area={data.area} state={data.state}/>;
}
export const ErrorBoundary=ForumRouteError;
