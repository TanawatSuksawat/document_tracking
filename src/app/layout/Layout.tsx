import { CssBaseline, Fab, useMediaQuery, ThemeProvider, Zoom, styled, useScrollTrigger } from "@mui/material";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import { mockMode } from "../../Const";
import React from "react";
import { Outlet, useMatches, useNavigate } from "react-router-dom";
import { useAppSelector } from "../../redux";
import { checkPermissions, useAuth } from "../modules/_auth";
import { ASideMenuList, RouteHandleType } from "../routes";
import { AllAppsDialog, ResKeyUpdator, TitleAppBar, VersionChecker } from "./components";
import { selectLayout } from "./layoutSlice";
import theme from "./theme";

const LayoutContainer = styled("div")({
    display: "flex",
    width: "100%",
});

const LayoutContentContainer = styled("div")(({ theme }) => ({
    flexGrow: 1,
    padding: theme.spacing(3),
    minWidth: 0,
    [theme.breakpoints.down("sm")]: { paddingInline: theme.spacing(1.5) },
    paddingTop: `calc(${theme.spacing(3)} + 96px)`,
    overflowX: "hidden",
}));

const ScrollTopDiv = styled("div")(({ theme }) => ({
    position: "fixed",
    bottom: theme.spacing(11),
    right: theme.spacing(2),
}));

const ScrollTop = ({ children }: { children: React.ReactNode }) => {
    const trigger = useScrollTrigger({
        disableHysteresis: true,
        threshold: 100,
    });

    const handleClick = () => {
        window.scrollTo(0, 0);
    };

    return (
        <Zoom in={trigger}>
            <ScrollTopDiv onClick={handleClick} role="presentation">
                {children}
            </ScrollTopDiv>
        </Zoom>
    );
};

const Layout = () => {
    const selectedTheme = theme[0];
    const desktop = useMediaQuery(selectedTheme.breakpoints.up("lg"));
    const { drawerOpen } = useAppSelector(selectLayout);
    const matches = useMatches();
    const navigate = useNavigate();
    const { isAuthenticated, permissions } = useAuth();

    if (!isAuthenticated) {
        return;
    }

    const matchHandle = matches[matches.length - 1].handle as RouteHandleType;

    if (matchHandle.permissions) {
        const hasPermission = checkPermissions(permissions, matchHandle.permissions, matchHandle.condition);

        if (!hasPermission) {
            navigate("/unauthorized");

            return;
        }
    }

    return (
        <ThemeProvider theme={selectedTheme}>
            <LayoutContainer>
                <CssBaseline />
                <ResKeyUpdator />
                {!mockMode && <VersionChecker />}
                <TitleAppBar />
                <ASideMenuList />
                <LayoutContentContainer
                    style={{
                        marginLeft: desktop && drawerOpen ? selectedTheme.drawerWidth : 0,
                    }}
                >
                    <a id="back-to-top-anchor" />
                    <Outlet />
                    <ScrollTop>
                        <Fab color="primary" size="small" aria-label="scroll back to top">
                            <KeyboardArrowUp />
                        </Fab>
                    </ScrollTop>
                    {!mockMode && <AllAppsDialog />}
                </LayoutContentContainer>
            </LayoutContainer>
        </ThemeProvider>
    );
};

export default Layout;
