import Save from "@mui/icons-material/Save";
import Close from "@mui/icons-material/Close";
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Typography, Alert } from "@mui/material";
import dayjs from "dayjs";
import { useFormik } from "formik";
import { BoxRecord, DocumentRecord, branches, choices, compatible, statuses } from "../../api/tracking.mock";
import { useAccess, useUpdateTracking } from "../../api/tracking.query";
import { FormikDropdown, swalSuccess } from "../_common";

type Props = { docs: DocumentRecord[]; boxes: BoxRecord[]; status: boolean; onClose: (saved: boolean) => void };
export default function DocumentDialog({ docs, boxes, status, onClose }: Props) {
    const { employee } = useAccess();
    const update = useUpdateTracking();
    const targets = boxes.filter((b) => docs.every((d) => compatible(d, b) && d.boxId !== b.id));
    const formik = useFormik({
        initialValues: { branch: docs[0].branch, value: "" },
        validate: (v) => (v.value ? {} : { value: "กรุณาเลือกข้อมูล" }),
        onSubmit: ({ value }) => {
            update.mutate(
                (db) => {
                    const now = dayjs().format("YYYY-MM-DD");
                    const box = db.boxes.find((b) => b.id === value);
                    for (const doc of db.documents.filter((d) => docs.some((item) => item.id === d.id))) {
                        if (status) doc.status = value;
                        else {
                            if (!box || !compatible(doc, box)) throw Error("ข้อมูลเอกสารไม่ตรงกับกล่องที่เลือก");
                            const previous = db.boxes.find((b) => b.id === doc.boxId);
                            if (previous) previous.updated = now;
                            doc.boxId = box.id;
                            doc.dispatchType = undefined;
                            doc.imported = now;
                            doc.employee = employee;
                            doc.outbound = statuses[box.sent ? 1 : 0];
                            box.updated = now;
                        }
                    }
                },
                {
                    onSuccess: () => {
                        onClose(true);
                        requestAnimationFrame(() => swalSuccess("Success", title + "สำเร็จ", "ตกลง"));
                    },
                }
            );
        },
    });
    const title = status ? "ปรับสถานะเอกสาร" : "จัดเข้ากล่องเอกสาร";
    return (
        <Dialog open fullWidth maxWidth="xs" onClose={() => onClose(false)}>
            <form
                onSubmit={formik.handleSubmit}
                noValidate
                style={{ display: "flex", flexDirection: "column", minHeight: 0 }}
            >
                <DialogTitle sx={{ bgcolor: "primary.main", color: "white" }}>{title}</DialogTitle>
                <DialogContent dividers>
                    <Stack gap={2.5}>
                        <Typography>
                            {title}ทั้งสิ้น <strong>{docs.length}</strong> ชุด{" "}
                            {targets.find((t) => t.id === formik.values.value)?.name}
                        </Typography>
                        {!status && (
                            <FormikDropdown
                                label="สาขา"
                                disabled
                                formik={formik}
                                name="branch"
                                data={choices(branches)}
                            />
                        )}
                        {!status && !targets.length ? (
                            <Alert severity="warning">
                                ไม่พบกล่องปลายทางที่ตรงกัน กรุณาตรวจสอบสาขา ประเภทงาน กิจกรรม
                                และบริษัทประกันของเอกสารที่เลือก หรือเพิ่มกล่องเอกสาร
                            </Alert>
                        ) : (
                            <FormikDropdown
                                label={status ? "สถานะเอกสาร" : "ชื่อแฟ้ม"}
                                required
                                name="value"
                                data={status ? choices(statuses) : targets}
                                formik={formik}
                            />
                        )}
                        {!status && (
                            <Stack direction="row" justifyContent="space-between">
                                <Typography color="text.secondary">ผู้นำเข้า</Typography>
                                {employee}
                            </Stack>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button
                        type="submit"
                        startIcon={<Save />}
                        disabled={update.isLoading || (!status && !targets.length)}
                    >
                        บันทึก
                    </Button>
                    <Button variant="outlined" startIcon={<Close />} onClick={() => onClose(false)}>
                        ยกเลิก
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
