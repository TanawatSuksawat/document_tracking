import QueuePlayNext from "@mui/icons-material/QueuePlayNext";
import Inventory2 from "@mui/icons-material/Inventory2";
import { Badge, Drawer, DrawerProps, List, styled, useMediaQuery, useTheme } from "@mui/material";
import React, { useEffect } from "react";
import { APP_INFO } from "../../Const";
import { useAppDispatch, useAppSelector } from "../../redux";
import { MenuItem, selectLayout, setDrawerOpen } from "../layout";

export const ASideMenuList = () => {
    const layoutReducer = useAppSelector(selectLayout);
    const dispatch = useAppDispatch();
    const theme = useTheme();
    const handleOnClose = () => {
        dispatch(setDrawerOpen(!layoutReducer.drawerOpen));
    };

    // if screen size is large, show drawer permanently
    // else, show drawer temporarily

    const matches = useMediaQuery(theme.breakpoints.up("lg"));
    const [drawerProps, setDrawerProps] = React.useState<DrawerProps>({});

    useEffect(() => {
        if (matches) {
            setDrawerProps({ variant: "permanent" });
        } else {
            setDrawerProps({
                variant: "temporary",
                ModalProps: { keepMounted: false },
            });
        }

        dispatch(setDrawerOpen(matches));
    }, [matches]);

    return (
        <ASideMenuListDrawer
            open={layoutReducer.drawerOpen}
            {...drawerProps}
            onClose={handleOnClose}
            style={{ display: !matches || layoutReducer.drawerOpen ? "block" : "none" }}
        >
            <ASideMenuListContainer
                dense
                aria-label="เมนู"
                onClick={() => {
                    if (!matches) handleOnClose();
                }}
            >
                <ASideMenuListTopMenu />
                <MenuItem path="/documents" icon={<QueuePlayNext />} text="คิวงานเอกสาร" />
                <MenuItem path="/boxes" icon={<Inventory2 />} text="กล่องเอกสาร" />
            </ASideMenuListContainer>
        </ASideMenuListDrawer>
    );
};

const ASideMenuListContainer = styled(List)({
    width: "100%",
    maxWidth: 360,
});

const ASideMenuListTopMenu = () => {
    const { mode } = APP_INFO;
    const name = "Document Tracking";
    const TitleDiv = styled("div")(({ theme }) => ({
        display: "flex",
        backgroundColor: "#07518c",
        margin: "-8px 0 0 0",
        fontSize: theme.typography.body1.fontSize,
        color: theme.palette.primary.contrastText,
        height: "48px",
        justifyContent: "center",
        alignItems: "center",
        "& .MuiBadge-badge": { right: "-10px", fontSize: "0.65rem" },
    }));

    if (mode !== "" && mode !== "production") {
        return (
            <TitleDiv>
                <Badge badgeContent={mode.substring(0, 3).toUpperCase()} color="error">
                    {name}
                </Badge>
            </TitleDiv>
        );
    }

    return <TitleDiv>{name}</TitleDiv>;
};

const ASideMenuListDrawer = styled(Drawer)(({ theme }) => ({
    "& .MuiDrawer-paper": {
        width: theme.drawerWidth,
        backgroundColor: theme.palette.secondary.main,
        "& a.Mui-selected, & a.Mui-selected:hover": { backgroundColor: "#ffffff22", boxShadow: "inset 4px 0 #fbc02d" },
        "& a span": { fontSize: "1rem" },
        overflowX: "hidden",
    },
}));
