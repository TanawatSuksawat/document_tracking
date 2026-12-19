import dayjs from "dayjs";

// MasterData, followed by sample DataCenter values for this standalone mock.
export const statuses = ["รอส่งเอกสาร", "ส่งออกแล้ว", "ได้รับแล้ว", "ไม่ได้รับเอกสาร"];
export const rooms = Array.from(
    { length: 54 },
    (_, i) => "ABC"[Math.floor(i / 3) % 3] + (1 + Math.floor(i / 9)) + "0" + ((i % 3) + 1)
);
export const shelves = Array.from({ length: 6 }, (_, i) => "ชั้น " + (i + 1));
export const sources = ["ClaimAgent", "Policy Motor", "SSSph", "SSSpa"];
export const activities = ["เคลมโรงบาล", "เคลมสาขา", "ออกกรมธรรม์", "ยกเลิก", "สลักหลัง"];
export const storageTypes = ["บริษัทประกัน", "สาขา", "สำนักงานใหญ่"];
export const branches = ["สำนักงานใหญ่", "น่าน", "เชียงใหม่", "ขอนแก่น", "ชลบุรี"];
export const products = ["PH", "PA", "Motor"];
export const employees = ["00924 - มานี มานา", "00925 - ปิติ ใจดี", "00926 - ชูใจ ยินดี"];
export const insurers = ["เออร์โกประกันภัย", "บางกอกสหประกันภัย", "วิริยะประกันภัย"];
export const choices = (values: string[]) => values.map((name) => ({ id: name, name }));
export const destinations = [...insurers.map((name) => storageTypes[0] + " : " + name), ...storageTypes.slice(1)];
export const dateLabel = (iso?: string) => (iso ? dayjs(iso).format("DD MMM BBBB") : "-");

export interface BoxRecord {
    id: string;
    name: string;
    branch: string;
    activity: string;
    product: string;
    storage: string;
    insurer?: string;
    room?: string;
    shelf?: string;
    created: string;
    sent?: string;
    updated: string;
}
export interface DocumentRecord {
    id: string;
    branch: string;
    activity: string;
    product: string;
    insurer: string;
    source: string;
    status: string;
    entered: string;
    boxId?: string;
    imported?: string;
    employee?: string;
    outbound?: string;
    dispatchType?: "internal" | "external";
}
export type Database = { boxes: BoxRecord[]; documents: DocumentRecord[] };
export const compatible = (doc: DocumentRecord, box: BoxRecord) =>
    doc.branch === box.branch &&
    doc.product === box.product &&
    doc.activity === box.activity &&
    (!box.insurer || doc.insurer === box.insurer);

export function sampleData(): Database {
    const boxes: BoxRecord[] = [],
        documents: DocumentRecord[] = [];
    const date = (days: number) => dayjs("2026-12-03").subtract(days, "day").format("YYYY-MM-DD");
    for (let i = 0; i < 32; i++) {
        const branch = branches[i % 3 === 0 ? 0 : i % branches.length];
        const activity = activities[i % 5],
            product = products[i % 3],
            insurer = insurers[i % 3];
        const source = i % 5 < 2 ? sources[0] : sources[1 + (i % 3)];
        const storage = storageTypes[i % 4 < 2 ? 0 : (i % 4) - 1];
        const created = date(i + 10);
        const box: BoxRecord = {
            id: String(i + 1),
            name:
                "DCR69" +
                String(i + 1).padStart(2, "0") +
                "_" +
                product +
                "_" +
                (source === "ClaimAgent" ? "Claim" : source) +
                (i === 1 ? "_" + insurer : ""),
            branch,
            product,
            activity,
            storage,
            insurer: storage === storageTypes[0] ? insurer : undefined,
            room: i % 5 === 4 ? undefined : rooms[(18 + i * 5) % 54],
            shelf: i % 5 === 4 ? undefined : shelves[(2 + i) % 6],
            created,
            updated: date(i + 1),
            sent: i % 4 === 1 ? date(i + 1) : undefined,
        };
        boxes.push(box);
        const count = i === 0 ? 26 : i % 6;
        for (let j = 0; j <= count; j++) {
            const filed = j < count;
            documents.push({
                id:
                    ["0932942CL9224567", "0932943CL1824567", "0932245CL1234567"][documents.length] ??
                    "0" + (932940 + documents.length) + "CL" + (1224567 + documents.length * 19),
                branch,
                activity,
                product,
                insurer,
                source,
                status: statuses[(j + i + 2) % 4],
                entered: date(i + (j < 3 ? j : (j % 9) + 2) + 5),
                boxId: filed ? box.id : undefined,
                imported: filed ? date(i + (j % 5) + 1) : undefined,
                employee: filed ? employees[j % 3] : undefined,
                outbound: filed ? statuses[box.sent ? 1 : 0] : undefined,
            });
        }
    }
    return { boxes, documents };
}

export const storageKey = "document-tracking.sample.v1";
export function readData(): Database {
    const raw = sessionStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : sampleData();
}
