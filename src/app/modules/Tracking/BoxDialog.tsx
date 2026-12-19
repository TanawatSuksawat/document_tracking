import Save from "@mui/icons-material/Save";
import Close from "@mui/icons-material/Close";
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Typography } from "@mui/material";
import dayjs, { Dayjs } from "dayjs";
import { useFormik } from "formik";
import { z } from "zod";
import { toFormikValidationSchema } from "zod-formik-adapter";
import {
    BoxRecord,
    activities,
    branches,
    choices,
    destinations,
    products,
    rooms,
    shelves,
    statuses,
} from "../../api/tracking.mock";
import { removeBox, useAccess, useUpdateTracking } from "../../api/tracking.query";
import { FormikTextField, FormikDropdown, swalSuccess, swalConfirm } from "../_common";
import FormikDatePicker from "../_common/components/CustomFormik/FormikDatePicker";

export function useDeleteBox() {
    const update = useUpdateTracking();
    return async (box: BoxRecord, done?: () => void) => {
        const confirm = await swalConfirm(
            "Confirm",
            "ยืนยันการลบกล่องเอกสาร " + box.name + " เอกสารภายในจะกลับไปอยู่ในคิว",
            "ยืนยัน",
            "ยกเลิก"
        );
        if (confirm.isConfirmed)
            update.mutate((db) => removeBox(db, box), {
                onSuccess: () => {
                    done?.();
                    swalSuccess("Success", "ลบกล่องเอกสารสำเร็จ", "ตกลง");
                },
            });
    };
}
const required = z.string({ required_error: "กรุณาเลือกข้อมูล" }).trim().min(1, "กรุณาระบุข้อมูล");
export default function BoxDialog({ box, onClose }: { box?: BoxRecord; onClose: () => void }) {
    const { branch } = useAccess();
    const update = useUpdateTracking();
    const formik = useFormik({
        initialValues: {
            branch: box?.branch ?? branch ?? branches[0],
            name: box?.name ?? "",
            activity: box?.activity,
            product: box?.product,
            destination: box?.insurer ? box.storage + " : " + box.insurer : box?.storage,
            sent: (box?.sent ? dayjs(box.sent) : null) as Dayjs | null,
            room: box?.room,
            shelf: box?.shelf,
        },
        validationSchema: toFormikValidationSchema(
            z.object({
                branch: required,
                name: z
                    .string({ required_error: "กรุณาระบุชื่อกล่องเอกสาร" })
                    .trim()
                    .min(1, "กรุณาระบุชื่อกล่องเอกสาร")
                    .max(250),
                activity: required,
                product: required,
                destination: required,
            })
        ),
        validate: (v) => (v.sent && !v.sent.isValid() ? { sent: "วันที่ไม่ถูกต้อง" } : {}),
        onSubmit: (v) => {
            update.mutate(
                (db) => {
                    const name = v.name.trim();
                    if (
                        db.boxes.some(
                            (b) =>
                                b.id !== box?.id && b.name.toLowerCase() === name.toLowerCase() && b.branch === v.branch
                        )
                    )
                        throw Error("ชื่อกล่องเอกสารนี้มีอยู่แล้วในสาขา");
                    const [storage, insurer] = v.destination!.split(" : ");
                    const now = dayjs().format("YYYY-MM-DD");
                    const entry: BoxRecord = {
                        id: box?.id ?? String(Date.now()),
                        name,
                        branch: v.branch,
                        activity: v.activity!,
                        product: v.product!,
                        storage,
                        insurer,
                        room: v.room,
                        shelf: v.shelf,
                        sent: v.sent?.format("YYYY-MM-DD"),
                        created: box?.created ?? now,
                        updated: now,
                    };
                    if (box) {
                        db.boxes = db.boxes.map((b) => (b.id === box.id ? entry : b));
                        db.documents
                            .filter((d) => d.boxId === box.id)
                            .forEach((d) => {
                                if (box.sent !== entry.sent) {
                                    d.outbound = statuses[entry.sent ? 1 : 0];
                                    d.dispatchType = undefined;
                                }
                            });
                    } else db.boxes.unshift(entry);
                },
                {
                    onSuccess: () => {
                        onClose();
                        requestAnimationFrame(() =>
                            swalSuccess("Success", box ? "แก้ไขกล่องเอกสารสำเร็จ" : "เพิ่มกล่องเอกสารสำเร็จ", "ตกลง")
                        );
                    },
                }
            );
        },
    });
    return (
        <Dialog open fullWidth maxWidth="xs" onClose={onClose}>
            <form
                onSubmit={formik.handleSubmit}
                noValidate
                style={{ display: "flex", flexDirection: "column", minHeight: 0 }}
            >
                <DialogTitle sx={{ bgcolor: "primary.main", color: "white" }}>
                    {box ? "แก้ไข" : "เพิ่ม"}กล่องเอกสาร
                </DialogTitle>
                <DialogContent dividers>
                    <Stack gap={2}>
                        <Typography>สาขาที่จัดเก็บ</Typography>
                        <FormikDropdown
                            label="สาขา"
                            name="branch"
                            formik={formik}
                            data={choices(branches)}
                            disabled={!!box || !!branch}
                        />
                        <Typography>รายละเอียดกล่องเอกสาร</Typography>
                        <FormikTextField
                            label="ชื่อกล่องเอกสาร"
                            name="name"
                            inputProps={{ maxLength: 250 }}
                            formik={formik}
                            required
                        />
                        <FormikDropdown
                            label="กิจกรรม"
                            name="activity"
                            data={choices(activities)}
                            formik={formik}
                            required
                        />
                        <FormikDropdown
                            label="ประเภทงาน"
                            name="product"
                            data={choices(products)}
                            formik={formik}
                            required
                        />
                        <FormikDropdown
                            label="แหล่งจัดเก็บ"
                            name="destination"
                            data={choices(destinations)}
                            formik={formik}
                            required
                        />
                        <FormikDatePicker label="วันที่ส่งเอกสาร" name="sent" formik={formik} fieldClearable />
                        <Typography>ที่อยู่จัดเก็บ</Typography>
                        <FormikDropdown
                            label="ห้อง"
                            name="room"
                            data={choices(rooms)}
                            firstItemText="ไม่ระบุ"
                            formik={formik}
                        />
                        <FormikDropdown
                            label="ชั้นวาง"
                            name="shelf"
                            data={choices(shelves)}
                            firstItemText="ไม่ระบุ"
                            formik={formik}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button type="submit" startIcon={<Save />} disabled={update.isLoading}>
                        บันทึก
                    </Button>
                    <Button variant="outlined" startIcon={<Close />} onClick={onClose}>
                        ยกเลิก
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
