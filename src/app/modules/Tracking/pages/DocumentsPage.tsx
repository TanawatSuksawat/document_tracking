import AddBox from "@mui/icons-material/AddBox";
import QueuePlayNext from "@mui/icons-material/QueuePlayNext";
import SwapVerticalCircle from "@mui/icons-material/SwapVerticalCircle";
import DriveFolderUpload from "@mui/icons-material/DriveFolderUpload";
import Close from "@mui/icons-material/Close";
import Search from "@mui/icons-material/Search";
import ReadMore from "@mui/icons-material/ReadMore";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import {
    Box,
    Paper,
    Typography,
    Button,
    IconButton,
    Menu,
    MenuItem,
    LinearProgress,
    Alert,
    Link as MuiLink,
} from "@mui/material";
import { MUIDataTableColumn } from "mui-datatables";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import dayjs from "dayjs";
import {
    branches,
    statuses,
    employees,
    sources,
    products,
    activities,
    choices,
    dateLabel,
    DocumentRecord,
} from "../../../api/tracking.mock";
import { useAccess, useDocuments, useSearch, useUpdateTracking } from "../../../api/tracking.query";
import {
    FormikCheckbox,
    FormikTextField,
    FormikDropdown,
    StandardDataTable,
    swalConfirm,
    swalInfo,
    swalWarning,
    swalSuccess,
} from "../../_common";
import FormikDatePicker from "../../_common/components/CustomFormik/FormikDatePicker";
import BoxSummary from "../BoxSummary";
import DocumentDialog from "../DocumentDialog";
import { tableOptions } from "../table";

export default function DocumentsPage() {
    const { boxId } = useParams();
    const detail = !!boxId;
    const state = useSearch(!detail);
    const { formik, page, search, setPage, selected, select } = state;
    const { branch, canEdit } = useAccess();
    const { data, isLoading, isError } = useDocuments(search, page, boxId);
    const rows = data?.rows ?? [];
    const [menu, setMenu] = useState<{ anchor: HTMLElement; doc: DocumentRecord }>();
    const [expanded, expand] = useState<string[]>([]);
    const [dialog, setDialog] = useState<{ status: boolean; docs: DocumentRecord[] }>();
    const update = useUpdateTracking();
    const group = (doc: DocumentRecord) =>
        selected.includes(doc.id) ? data!.docs.filter((d) => selected.includes(d.id)) : [doc];
    const open = (status: boolean, docs = data?.docs.filter((d) => selected.includes(d.id)) ?? []) => {
        setMenu(undefined);
        if (!docs.length) {
            swalWarning("ยังไม่ได้เลือกเอกสาร", "กรุณาเลือกเอกสารอย่างน้อย 1 รายการ", "ตกลง");
            return;
        }
        setDialog({ status, docs });
    };
    const change = async (doc: DocumentRecord, action: "remove" | "internal" | "external") => {
        setMenu(undefined);
        const docs = group(doc);
        const title = { remove: "นำออกจากกล่อง", internal: "ส่งออกภายใน", external: "ส่งออกภายนอก" }[action];
        if (!(await swalConfirm(title, "ยืนยันการทำรายการ " + docs.length + " ชุด", "ยืนยัน", "ยกเลิก")).isConfirmed)
            return;
        update.mutate(
            (db) => {
                const now = dayjs().format("YYYY-MM-DD");
                const box = db.boxes.find((b) => b.id === boxId)!;
                box.updated = now;
                if (action !== "remove") box.sent = now;
                for (const d of db.documents.filter((d) => docs.some((item) => item.id === d.id))) {
                    if (action === "remove") {
                        d.boxId = undefined;
                        d.employee = undefined;
                        d.imported = undefined;
                        d.outbound = undefined;
                        d.dispatchType = undefined;
                    } else {
                        d.outbound = statuses[1];
                        d.dispatchType = action;
                    }
                }
            },
            {
                onSuccess: () => {
                    select([]);
                    swalSuccess("Success", title + "สำเร็จ", "ตกลง");
                },
            }
        );
    };
    const showDocument = (doc: DocumentRecord) =>
        swalInfo(
            doc.source + " • " + doc.id,
            [doc.branch, doc.product, doc.activity, doc.insurer, doc.status, "ข้อมูลจำลอง"].join(" • ")
        );
    const dateField = detail ? "imported" : "entered";
    const columns: MUIDataTableColumn[] = [
        {
            name: "id",
            label: "รหัสเอกสาร",
            options: {
                customBodyRenderLite: (i: number) => (
                    <MuiLink component="button" onClick={() => showDocument(rows[i])}>
                        {rows[i].id}
                    </MuiLink>
                ),
            },
        },
        { name: "branch", label: "สาขา" },
        { name: "product", label: "ประเภทงาน" },
        {
            name: "activity",
            label: "กิจกรรม",
            options: {
                customBodyRenderLite: (i: number) => (
                    <>
                        {rows[i].activity}
                        <br />
                        {rows[i].insurer}
                    </>
                ),
            },
        },
        { name: "source", label: "ระบบต้นทาง" },
        detail
            ? {
                  name: "outbound",
                  label: "บันทึกส่งออก",
                  options: {
                      customBodyRenderLite: (i: number) => (
                          <>
                              {rows[i].outbound}
                              {rows[i].dispatchType && (
                                  <>
                                      <br />
                                      {rows[i].dispatchType === "internal" ? "ภายใน" : "ภายนอก"}
                                  </>
                              )}
                          </>
                      ),
                  },
              }
            : {
                  name: "boxId",
                  label: "กล่องเอกสาร",
                  options: {
                      customBodyRenderLite: (i: number) => {
                          const doc = rows[i],
                              box = data?.boxes.find((b) => b.id === doc.boxId);
                          if (!box) return "-";
                          const visible = expanded.includes(doc.id);
                          return (
                              <>
                                  <Link to={"/boxes/" + box.id}>{box.name}</Link>
                                  <IconButton
                                      aria-label="ตำแหน่งจัดเก็บ"
                                      aria-expanded={visible}
                                      onClick={() =>
                                          expand(
                                              visible ? expanded.filter((id) => id !== doc.id) : [...expanded, doc.id]
                                          )
                                      }
                                  >
                                      {visible ? <ExpandLess /> : <ExpandMore />}
                                  </IconButton>
                                  {visible && (
                                      <div>
                                          ห้อง {box.room ?? "-"}
                                          <br />
                                          {box.shelf ?? "ชั้น -"}
                                      </div>
                                  )}
                              </>
                          );
                      },
                  },
              },
        { name: "status", label: "สถานะเอกสาร" },
        ...(detail
            ? [
                  {
                      name: "employee",
                      label: "ผู้นำเข้า",
                      options: {
                          customBodyRender: (v: string) => (
                              <>
                                  {v?.split(" - ")[0]}
                                  <br />
                                  {v?.split(" - ")[1]}
                              </>
                          ),
                      },
                  },
              ]
            : []),
        {
            name: dateField,
            label: detail ? "วันที่นำเข้า" : "วันที่เข้าระบบ",
            options: { sort: true, customBodyRender: dateLabel },
        },
        ...(detail && canEdit
            ? [
                  {
                      name: "actions",
                      label: " ",
                      options: {
                          customBodyRenderLite: (i: number) => (
                              <IconButton
                                  aria-label={"จัดการ " + rows[i].id}
                                  onClick={(e) => setMenu({ anchor: e.currentTarget, doc: rows[i] })}
                              >
                                  <ReadMore />
                              </IconButton>
                          ),
                      },
                  },
              ]
            : []),
    ].map((c) => ({ ...c, options: { sort: false, ...c.options } }));
    const dropdown = { formik, firstItemText: "ทั้งหมด", fullWidth: true };
    const activity = <FormikDropdown {...dropdown} name="activity" label="กิจกรรม" data={choices(activities)} />;
    const status = <FormikDropdown {...dropdown} name="status" label="สถานะเอกสาร" data={choices(statuses)} />;
    if (isError) return <Alert severity="error">ไม่สามารถโหลดเอกสารได้</Alert>;
    if (detail && isLoading) return <LinearProgress />;
    if (detail && !data?.box)
        return (
            <Alert severity="warning">
                ไม่พบกล่องเอกสารหรือไม่มีสิทธิ์เข้าถึง <Link to="/boxes">กลับสู่กล่องเอกสาร</Link>
            </Alert>
        );
    return (
        <Box className="tracking">
            {data?.box ? (
                <BoxSummary box={data.box} count={data.docs.length} sources={data.sources} />
            ) : (
                <Box className="heading">
                    <QueuePlayNext className="title-icon queue-icon" sx={{ bgcolor: "edit.main" }} />
                    <Typography variant="h6">คิวงานเอกสาร</Typography>
                    {canEdit && (
                        <>
                            <Button variant="outlined" startIcon={<SwapVerticalCircle />} onClick={() => open(true)}>
                                ปรับสถานะเอกสาร
                            </Button>
                            <Button
                                variant="outlined"
                                startIcon={<AddBox />}
                                onClick={() => swalInfo("เพิ่มเอกสาร", "รอข้อมูลรูปแบบการเพิ่มเอกสารจากระบบต้นทาง")}
                            >
                                เพิ่มเอกสาร
                            </Button>
                            <Button startIcon={<DriveFolderUpload />} onClick={() => open(false)}>
                                จัดเข้ากล่องเอกสาร
                            </Button>
                        </>
                    )}
                </Box>
            )}
            <Paper elevation={3}>
                <form className="filters" onSubmit={formik.handleSubmit} onReset={formik.handleReset}>
                    {detail && (
                        <Typography className="filter-label" variant="body2" color="text.secondary">
                            กรองข้อมูล
                        </Typography>
                    )}
                    <FormikTextField
                        formik={formik}
                        name="text"
                        label="รหัสเอกสาร"
                        inputProps={{ maxLength: 50 }}
                        InputLabelProps={{ shrink: true }}
                    />
                    {detail ? (
                        activity
                    ) : (
                        <FormikDropdown
                            {...dropdown}
                            name="branch"
                            label="สาขา"
                            disabled={!!branch}
                            data={choices(branches)}
                        />
                    )}
                    <FormikDropdown {...dropdown} name="product" label="ประเภทงาน" data={choices(products)} />
                    {!detail && activity}
                    <FormikDatePicker
                        formik={formik}
                        name="start"
                        label={detail ? "วันที่นำเข้า" : "วันที่เริ่มต้นเข้าระบบ"}
                        fieldClearable
                    />
                    {detail ? (
                        <FormikDropdown
                            {...dropdown}
                            name="outbound"
                            label="บันทึกการส่งออก"
                            data={choices(statuses)}
                        />
                    ) : (
                        <>
                            <FormikDatePicker
                                formik={formik}
                                name="end"
                                label="วันที่สิ้นสุดเข้าระบบ"
                                minDate={formik.values.start ?? undefined}
                                fieldClearable
                            />
                            <FormikDropdown {...dropdown} name="source" label="ระบบต้นทาง" data={choices(sources)} />
                            {status}
                        </>
                    )}
                    <Button type="submit" startIcon={<Search />}>
                        ค้นหา
                    </Button>
                    {detail ? (
                        <>
                            {status}
                            <FormikDropdown {...dropdown} name="employee" label="ผู้นำเข้า" data={choices(employees)} />
                        </>
                    ) : (
                        <FormikCheckbox formik={formik} name="missing" label="เฉพาะเอกสารที่ยังไม่จัดเข้าแฟ้ม" />
                    )}
                    <Button type="reset" variant="outlined" startIcon={<Close />}>
                        ล้างฟอร์ม
                    </Button>
                </form>
                {isLoading && <LinearProgress />}
                <StandardDataTable
                    name={detail ? "contents" : "documents"}
                    columns={columns}
                    data={rows}
                    color="primary"
                    displayToolbar={false}
                    isLoading={isLoading}
                    paginated={data?.pagination}
                    setPaginated={setPage}
                    options={tableOptions(rows, state, dateField)}
                />
            </Paper>
            {menu && (
                <Menu open anchorEl={menu.anchor} onClose={() => setMenu(undefined)}>
                    <MenuItem onClick={() => open(false, group(menu.doc))}>ย้ายเอกสาร</MenuItem>
                    <MenuItem onClick={() => change(menu.doc, "remove")}>นำออกจากกล่อง</MenuItem>
                    <MenuItem onClick={() => change(menu.doc, "internal")}>ส่งออกภายใน</MenuItem>
                    <MenuItem onClick={() => change(menu.doc, "external")}>ส่งออกภายนอก</MenuItem>
                </Menu>
            )}
            {dialog && data && (
                <DocumentDialog
                    {...dialog}
                    boxes={data.boxes}
                    onClose={(saved) => {
                        setDialog(undefined);
                        if (saved) select([]);
                    }}
                />
            )}
        </Box>
    );
}
