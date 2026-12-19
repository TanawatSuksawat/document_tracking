import {
    AppBar,
    Breadcrumbs,
    Divider,
    Grid,
    Icon,
    IconButton,
    Slide,
    Stack,
    Toolbar,
    Typography,
    styled,
    useScrollTrigger,
} from "@mui/material";
import Menu from "@mui/icons-material/Menu";
import { Avatar, Select, MenuItem, useMediaQuery } from "@mui/material";
import { mockMode, PermissionList } from "../../../Const";
import theme from "../theme";
import { useBoxName } from "../../api/tracking.query";
import React from "react";
import { Link, useLocation, useMatches } from "react-router-dom";
import { UserMenu } from ".";
import { useAppDispatch, useAppSelector } from "../../../redux/hook";
import { RouteHandleType } from "../../routes";
import { setDrawerOpen } from "../layoutSlice";

const TitleAppToolbar = styled(Toolbar)(({ theme }) => ({
    backgroundColor: theme.palette.background.paper,
}));

const TitleAppIconButton = styled(IconButton)(({ theme }) => ({
    marginRight: theme.spacing(2),
}));

const TitleAppPageTitle = styled(Typography)(({ theme }) => ({
    fontWeight: theme.typography.fontWeightBold,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    overflow: "hidden",
    fontSize: "1.2rem",
}));

type HideOnScrollProps = {
    children: React.ReactNode;
    windows?: Window;
};

const HideOnScroll = ({ children, windows }: HideOnScrollProps) => {
    const trigger = useScrollTrigger({ target: windows ?? undefined });

    return (
        <Slide appear={false} direction="down" in={!trigger}>
            <div style={{ display: trigger ? "none" : "block" }}>{children}</div>
        </Slide>
    );
};

const StyledBreadcrumbIcon = styled(Icon)(({ theme }) => ({
    marginRight: theme.spacing(1),
    fontSize: "1.25rem",
}));

const Breadcrumb = ({ boxName }: { boxName?: string }) => {
    const location = useLocation();
    const matches = useMatches();

    const crumbs = matches.filter(
        (match, i) => !match.pathname.endsWith("/") && match.pathname !== matches[i - 1]?.pathname
    );

    return (
        <TitleAppToolbar variant="dense">
            <Breadcrumbs aria-label="breadcrumb">
                {crumbs.map((crumb, index) => {
                    const handle = crumb.handle as RouteHandleType;

                    let title = crumb.params.boxId && index === crumbs.length - 1 && boxName ? boxName : handle.title;
                    if (handle.getTitle && crumb.data) title = handle.getTitle(crumb.data);

                    return index === crumbs.length - 1 ? (
                        <Typography noWrap sx={{ maxWidth: "65vw" }} color="textPrimary" key={crumb.pathname}>
                            {handle.icon && <StyledBreadcrumbIcon>{handle.icon}</StyledBreadcrumbIcon>}
                            {title}
                        </Typography>
                    ) : (
                        <Link color="inherit" to={crumb.pathname} key={crumb.pathname}>
                            {handle.icon && <StyledBreadcrumbIcon>{handle.icon}</StyledBreadcrumbIcon>}
                            {title}
                        </Link>
                    );
                })}
                {location.pathname === "/" && (
                    <Typography component="div" color="textPrimary" key={location.pathname}>
                        <Stack direction={"row"}>
                            <StyledBreadcrumbIcon>home</StyledBreadcrumbIcon>
                            Home
                        </Stack>
                    </Typography>
                )}
            </Breadcrumbs>
        </TitleAppToolbar>
    );
};

const TitleAppBar = () => {
    const dispatch = useAppDispatch();
    const { data: boxName } = useBoxName();
    const desktop = useMediaQuery(theme[0].breakpoints.up("lg"));

    const layoutReducer = useAppSelector((state) => state.layout);

    const matches = useMatches();
    const crumbs = matches.filter(
        (match, i) => !match.pathname.endsWith("/") && match.pathname !== matches[i - 1]?.pathname
    );

    const handleDrawerToggle = () => {
        dispatch(setDrawerOpen(!layoutReducer.drawerOpen));
    };

    const HeaderBar = styled(AppBar)(({ theme }) => ({
        width: `calc(100% - ${desktop && layoutReducer.drawerOpen ? theme.drawerWidth : 0}px)`,
        left: desktop && layoutReducer.drawerOpen ? theme.drawerWidth : 0,
        transition: theme.transitions.create(["left"], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.standard,
        }),
    }));

    let pageTitle = "Home";

    if (crumbs.length > 0) {
        const handle = crumbs[crumbs.length - 1].handle as RouteHandleType;

        if (handle.getTitle && crumbs[crumbs.length - 1].data) {
            pageTitle = handle.getTitle(crumbs[crumbs.length - 1].data);
        } else {
            pageTitle = handle.title;
        }
    }

    return (
        <HeaderBar position="fixed" color="default">
            <TitleAppToolbar variant="dense">
                <Grid container direction="row" wrap="nowrap">
                    <Grid container item sx={{ minWidth: 0 }} alignItems="center" wrap="nowrap">
                        <TitleAppIconButton edge="start" aria-label="เมนู" onClick={handleDrawerToggle}>
                            <Menu />
                        </TitleAppIconButton>
                        <TitleAppPageTitle color="primary">{boxName ?? pageTitle}</TitleAppPageTitle>
                    </Grid>
                    <Grid container item sx={{ width: "auto" }} justifyContent="flex-end" wrap="nowrap">
                        {mockMode ? (
                            <Stack direction="row" alignItems="center" spacing={1}>
                                <Avatar sx={{ width: 32, height: 32, fontSize: 14, bgcolor: "secondary.main" }}>
                                    มน
                                </Avatar>
                                <Typography variant="body2" noWrap sx={{ display: { xs: "none", sm: "block" } }}>
                                    มานี มานา (00924)
                                </Typography>
                                <Select
                                    variant="standard"
                                    disableUnderline
                                    inputProps={{ "aria-label": "บทบาทจำลอง" }}
                                    sx={{ fontSize: 14, color: "secondary.main" }}
                                    value={sessionStorage.getItem("tracking.role") ?? PermissionList.Admin}
                                    onChange={(e) => {
                                        sessionStorage.setItem("tracking.role", e.target.value);
                                        window.location.reload();
                                    }}
                                >
                                    <MenuItem value={PermissionList.Admin}>Admin</MenuItem>
                                    <MenuItem value={PermissionList.MO}>MO</MenuItem>
                                    <MenuItem value="viewer">ดูอย่างเดียว</MenuItem>
                                </Select>
                            </Stack>
                        ) : (
                            <UserMenu />
                        )}
                    </Grid>
                </Grid>
            </TitleAppToolbar>
            <HideOnScroll>
                <Divider light />
                <Breadcrumb boxName={boxName ?? undefined} />
            </HideOnScroll>
        </HeaderBar>
    );
};

export default TitleAppBar;
