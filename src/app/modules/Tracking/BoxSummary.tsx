import ContentCopy from "@mui/icons-material/ContentCopy";
import Delete from "@mui/icons-material/Delete";
import Edit from "@mui/icons-material/Edit";
import Print from "@mui/icons-material/Print";
import Source from "@mui/icons-material/Source";
import { Paper, Box, Typography, IconButton, Button, Divider, Link, Snackbar } from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BoxRecord, dateLabel } from "../../api/tracking.mock";
import { useAccess } from "../../api/tracking.query";
import BoxDialog, { useDeleteBox } from "./BoxDialog";

export default function BoxSummary({ box, count, sources }: { box: BoxRecord; count: number; sources: string }) {
    const { canEdit } = useAccess();
    const navigate = useNavigate();
    const remove = useDeleteBox();
    const [edit, setEdit] = useState(false);
    const [message, notify] = useState("");
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(box.name);
            notify("คัดลอกชื่อกล่องแล้ว");
        } catch {
            notify("ไม่สามารถคัดลอกชื่อกล่องได้");
        }
    };
    const fields = [
        ["สาขา", box.branch],
        ["ประเภทงาน", box.product],
        ["กิจกรรม", box.activity],
        ["ระบบต้นทาง", sources],
        ["จำนวนเอกสาร", count + " ชุด"],
        ["แหล่งจัดเก็บ", [box.storage, box.insurer].filter(Boolean).join(" : ")],
        ["ห้อง", box.room],
        ["ชั้นวาง", box.shelf?.split(" ")[1]],
        ["วันที่ส่งเอกสาร", dateLabel(box.sent)],
        ["วันที่สร้าง", dateLabel(box.created)],
        ["แก้ไขล่าสุด", dateLabel(box.updated)],
    ];
    return (
        <Paper elevation={3} sx={{ mb: 2 }}>
            <Box className="heading" sx={{ p: 1.5 }}>
                <Source className="title-icon" />
                <Box sx={{ flex: 1, minWidth: 160, overflowWrap: "anywhere" }}>
                    <Typography variant="caption" color="text.secondary">
                        กล่องเอกสาร
                    </Typography>
                    <br />
                    <Link component="button" onClick={copy} sx={{ textAlign: "left", overflowWrap: "anywhere" }}>
                        {box.name}
                    </Link>
                    <IconButton aria-label="คัดลอกชื่อกล่อง" onClick={copy}>
                        <ContentCopy fontSize="small" />
                    </IconButton>
                </Box>
                {canEdit && (
                    <>
                        <Button variant="outlined" color="warning" startIcon={<Edit />} onClick={() => setEdit(true)}>
                            แก้ไข
                        </Button>
                        <Button
                            color="error"
                            startIcon={<Delete />}
                            onClick={() => remove(box, () => navigate("/boxes", { replace: true }))}
                        >
                            ลบ
                        </Button>
                        <Button startIcon={<Print />} onClick={() => window.print()}>
                            พิมพ์
                        </Button>
                    </>
                )}
            </Box>
            <Divider />
            <Box sx={{ display: "flex", gap: 2.5, flexWrap: "wrap", px: 2, py: 1.25 }}>
                {fields.map(([key, value]) => (
                    <Box key={key}>
                        <Typography variant="caption" color="text.secondary">
                            {key}
                        </Typography>
                        <Typography>{value || "-"}</Typography>
                    </Box>
                ))}
            </Box>
            {edit && <BoxDialog box={box} onClose={() => setEdit(false)} />}
            <Snackbar open={!!message} message={message} autoHideDuration={2200} onClose={() => notify("")} />
        </Paper>
    );
}
