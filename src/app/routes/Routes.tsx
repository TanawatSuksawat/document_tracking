import { Outlet } from "react-router-dom";
import DocumentsPage from "../modules/Tracking/pages/DocumentsPage";
import BoxesPage from "../modules/Tracking/pages/BoxesPage";
import { RouteMapType } from "./AuthRoutes";

const Routes: RouteMapType[] = [
    { path: "/documents", title: "คิวงานเอกสาร", element: <DocumentsPage key="queue" /> },
    {
        path: "/boxes",
        title: "กล่องเอกสาร",
        element: <Outlet />,
        children: [
            { index: true, title: "กล่องเอกสาร", element: <BoxesPage /> },
            { path: ":boxId", title: "รายละเอียดกล่องเอกสาร", element: <DocumentsPage key="detail" /> },
        ],
    },
];
export default Routes;
