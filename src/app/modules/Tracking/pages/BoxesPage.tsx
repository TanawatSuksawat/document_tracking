import CreateNewFolder from "@mui/icons-material/CreateNewFolder";
import Inventory2 from "@mui/icons-material/Inventory2";
import Close from "@mui/icons-material/Close";
import Search from "@mui/icons-material/Search";
import MoreVert from "@mui/icons-material/MoreVert";
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";
import { Box, Paper, Typography, Button, IconButton, Menu, MenuItem, LinearProgress, Alert } from "@mui/material";
import { MUIDataTableColumn } from "mui-datatables";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
    branches,
    rooms,
    shelves,
    storageTypes,
    products,
    activities,
    choices,
    dateLabel,
    BoxRecord,
} from "../../../api/tracking.mock";
import { useAccess, useBoxes, useSearch } from "../../../api/tracking.query";
import { FormikCheckbox, FormikTextField, FormikDropdown, StandardDataTable } from "../../_common";
import FormikDatePicker from "../../_common/components/CustomFormik/FormikDatePicker";
import BoxDialog, { useDeleteBox } from "../BoxDialog";
import { tableOptions } from "../table";

export default function BoxesPage() {
    const state = useSearch();
    const { formik, page, search, setPage } = state;
    const { branch, canEdit } = useAccess();
    const { data, isLoading, isError } = useBoxes(search, page);
    const rows = data?.rows ?? [];
    const [menu, setMenu] = useState<{ anchor: HTMLElement; box: BoxRecord }>();
    const [dialog, setDialog] = useState<BoxRecord | "create">();
    const deleteBox = useDeleteBox();
    const columns: MUIDataTableColumn[] = [
        {
            name: "name",
            label: "กล่องเอกสาร",
            options: { customBodyRenderLite: (i: number) => <Link to={"/boxes/" + rows[i].id}>{rows[i].name}</Link> },
        },
        { name: "branch", label: "สาขา" },
        { name: "activity", label: "กิจกรรม" },
        { name: "product", label: "ประเภทงาน" },
        {
            name: "count",
            label: "จำนวนเอกสาร",
            options: { customBodyRender: (n: number) => n + " ชุด", setCellProps: () => ({ align: "right" }) },
        },
        {
            name: "storage",
            label: "แหล่งจัดเก็บ",
            options: {
                customBodyRenderLite: (i: number) => (
                    <>
                        {rows[i].storage}
                        <br />
                        {rows[i].insurer}
                    </>
                ),
            },
        },
        { name: "room", label: "ห้อง", options: { customBodyRender: (v: string) => v ?? "-" } },
        { name: "shelf", label: "ชั้น", options: { customBodyRender: (v: string) => v?.split(" ")[1] ?? "-" } },
        { name: "sent", label: "วันที่ส่งออก", options: { customBodyRender: dateLabel } },
        { name: "created", label: "วันที่สร้าง", options: { sort: true, customBodyRender: dateLabel } },
        {
            name: "id",
            label: " ",
            options: {
                display: canEdit,
                customBodyRenderLite: (i: number) => (
                    <IconButton
                        aria-label={"จัดการ " + rows[i].name}
                        onClick={(e) => setMenu({ anchor: e.currentTarget, box: rows[i] })}
                    >
                        <MoreVert />
                    </IconButton>
                ),
            },
        },
    ].map((c) => ({ ...c, options: { sort: false, ...c.options } }));
    const dropdown = { formik, firstItemText: "ทั้งหมด", fullWidth: true };
    return (
        <Box className="tracking">
            <Box className="heading">
                <Inventory2 className="title-icon" />
                <Typography variant="h6">กล่องเอกสาร</Typography>
                {canEdit && (
                    <Button startIcon={<CreateNewFolder />} onClick={() => setDialog("create")}>
                        เพิ่มกล่องเอกสาร
                    </Button>
                )}
            </Box>
            <Paper elevation={3}>
                <form className="filters" onSubmit={formik.handleSubmit} onReset={formik.handleReset}>
                    <Typography className="filter-label" variant="body2" color="text.secondary">
                        กรองข้อมูล
                    </Typography>
                    <FormikTextField
                        formik={formik}
                        name="text"
                        label="กล่องเอกสาร"
                        inputProps={{ maxLength: 250 }}
                        InputLabelProps={{ shrink: true }}
                    />
                    <FormikDatePicker formik={formik} name="start" label="วันที่สร้าง" fieldClearable />
                    <FormikDropdown
                        {...dropdown}
                        name="branch"
                        label="สาขา"
                        disabled={!!branch}
                        data={choices(branches)}
                    />
                    <FormikDropdown {...dropdown} name="room" label="ห้อง" data={choices(rooms)} />
                    <FormikDropdown {...dropdown} name="shelf" label="ชั้น" data={choices(shelves)} />
                    <FormikDatePicker formik={formik} name="end" label="วันที่ส่งออก" fieldClearable />
                    <FormikDropdown {...dropdown} name="storage" label="แหล่งจัดเก็บ" data={choices(storageTypes)} />
                    <FormikDropdown {...dropdown} name="activity" label="กิจกรรม" data={choices(activities)} />
                    <Button type="submit" startIcon={<Search />}>
                        ค้นหา
                    </Button>
                    <FormikDropdown {...dropdown} name="product" label="ประเภทงาน" data={choices(products)} />
                    <FormikCheckbox formik={formik} name="missing" label="กล่องเอกสารที่ไม่มีที่จัดเก็บ" />
                    <Button type="reset" variant="outlined" startIcon={<Close />}>
                        ล้างฟอร์ม
                    </Button>
                </form>
                {isLoading && <LinearProgress />}
                {isError ? (
                    <Alert severity="error">ไม่สามารถโหลดกล่องเอกสารได้</Alert>
                ) : (
                    <StandardDataTable
                        name="boxes"
                        columns={columns}
                        data={rows}
                        color="primary"
                        displayToolbar={false}
                        isLoading={isLoading}
                        paginated={data?.pagination}
                        setPaginated={setPage}
                        options={tableOptions(rows, state, "created")}
                    />
                )}
            </Paper>
            {menu && (
                <Menu open anchorEl={menu.anchor} onClose={() => setMenu(undefined)}>
                    <MenuItem
                        onClick={() => {
                            setDialog(menu.box);
                            setMenu(undefined);
                        }}
                    >
                        <Edit fontSize="small" color="warning" sx={{ mr: 1 }} />
                        แก้ไข
                    </MenuItem>
                    <MenuItem
                        onClick={() => {
                            setMenu(undefined);
                            deleteBox(menu.box);
                        }}
                    >
                        <Delete fontSize="small" color="error" sx={{ mr: 1 }} />
                        ลบ
                    </MenuItem>
                </Menu>
            )}
            {dialog && (
                <BoxDialog box={dialog === "create" ? undefined : dialog} onClose={() => setDialog(undefined)} />
            )}
        </Box>
    );
}
