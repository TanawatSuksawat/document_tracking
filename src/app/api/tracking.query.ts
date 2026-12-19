import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import type { Dayjs } from "dayjs";
import { useParams } from "react-router-dom";
import { useState } from "react";
import { useFormik, FormikErrors } from "formik";
import { PermissionList } from "../../Const";
import { useAuth } from "../modules/_auth";
import { PaginationSortableDto, swalError } from "../modules/_common";
import { BoxRecord, Database, readData, storageKey } from "./tracking.mock";

export function useAccess() {
    const { permissions, roles, userProfile } = useAuth();
    const grants = [...permissions, ...roles];
    const admin = grants.includes(PermissionList.Admin);
    return {
        branch: admin ? undefined : userProfile?.branchDetail ?? "",
        canEdit: admin || grants.includes(PermissionList.MO),
        employee: userProfile?.employeeCode + " - " + userProfile?.fullName,
    };
}
export type Filters = {
    text: string;
    branch?: string;
    product?: string;
    activity?: string;
    source?: string;
    status?: string;
    room?: string;
    shelf?: string;
    storage?: string;
    employee?: string;
    outbound?: string;
    missing: boolean;
    start: Dayjs | null;
    end: Dayjs | null;
};
export function useSearch(range = false) {
    const { branch } = useAccess();
    const initialValues: Filters = { text: "", branch, missing: false, start: null, end: null };
    const [search, setSearch] = useState(initialValues);
    const [page, setPage] = useState<PaginationSortableDto>({ page: 1, recordsPerPage: 20 });
    const [selected, select] = useState<string[]>([]);
    const apply = (filters: Filters) => {
        setSearch(filters);
        select([]);
        setPage((p) => ({ ...p, page: 1 }));
    };
    const formik = useFormik<Filters>({
        initialValues,
        onSubmit: apply,
        onReset: () => apply(initialValues),
        validate: (values) => {
            const errors: FormikErrors<Filters> = {};
            if (values.start && !values.start.isValid()) errors.start = "วันที่ไม่ถูกต้อง";
            if (values.end && !values.end.isValid()) errors.end = "วันที่ไม่ถูกต้อง";
            else if (values.start && values.end?.isBefore(values.start, "day") && range)
                errors.end = "วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่มต้น";
            return errors;
        },
    });
    return { search, page, setPage, selected, select, formik };
}
export const queryKey = ["tracking"];
function paginate<T>(
    rows: T[],
    field: keyof T,
    { page = 1, recordsPerPage = 20, ascendingOrder }: PaginationSortableDto
) {
    rows.sort((a, b) => String(a[field]).localeCompare(String(b[field])) * (ascendingOrder ? 1 : -1));
    const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / recordsPerPage)));
    return {
        rows: rows.slice((currentPage - 1) * recordsPerPage, currentPage * recordsPerPage),
        pagination: { currentPage, recordsPerPage, totalAmountRecords: rows.length },
    };
}
const match = (value: string | undefined, filter?: string) => filter === undefined || value === filter;
const contains = (value: string, text: string) => value.toLowerCase().includes(text.trim().toLowerCase());
export function useBoxName() {
    const { boxId } = useParams();
    const { branch } = useAccess();
    return useQuery(
        [...queryKey, "box", branch, boxId],
        () => readData().boxes.find((box) => box.id === boxId && match(box.branch, branch))?.name ?? null,
        { enabled: !!boxId, retry: false }
    );
}
export function useBoxes(f: Filters, page: PaginationSortableDto) {
    const { branch } = useAccess();
    return useQuery(
        [...queryKey, "boxes", branch, f, page],
        () => {
            const { boxes, documents } = readData();
            const rows = boxes
                .filter(
                    (b) =>
                        match(b.branch, branch) &&
                        match(b.branch, f.branch) &&
                        contains(b.name, f.text) &&
                        match(b.room, f.room) &&
                        match(b.shelf, f.shelf) &&
                        match(b.activity, f.activity) &&
                        match(b.product, f.product) &&
                        match(b.storage, f.storage) &&
                        match(b.created, f.start?.format("YYYY-MM-DD")) &&
                        match(b.sent, f.end?.format("YYYY-MM-DD")) &&
                        (!f.missing || !b.room || !b.shelf)
                )
                .map((b) => ({ ...b, count: documents.filter((d) => d.boxId === b.id).length }));
            return paginate(rows, "created", page);
        },
        { retry: false }
    );
}
export function useDocuments(f: Filters, page: PaginationSortableDto, boxId?: string) {
    const { branch } = useAccess();
    return useQuery(
        [...queryKey, "documents", branch, boxId, f, page],
        () => {
            const data = readData();
            const boxes = data.boxes.filter((b) => match(b.branch, branch));
            const box = boxes.find((b) => b.id === boxId);
            const docs = data.documents.filter((d) => match(d.branch, branch) && match(d.boxId, boxId));
            const start = f.start?.format("YYYY-MM-DD"),
                end = f.end?.format("YYYY-MM-DD");
            const filtered = docs.filter(
                (d) =>
                    contains(d.id, f.text) &&
                    match(d.branch, f.branch) &&
                    match(d.product, f.product) &&
                    match(d.activity, f.activity) &&
                    match(d.source, f.source) &&
                    match(d.status, f.status) &&
                    match(d.outbound, f.outbound) &&
                    match(d.employee, f.employee) &&
                    (!f.missing || !d.boxId) &&
                    (boxId ? match(d.imported, start) : (!start || d.entered >= start) && (!end || d.entered <= end))
            );
            return {
                ...paginate(filtered, boxId ? "imported" : "entered", page),
                box,
                boxes,
                docs,
                sources: [...new Set(docs.map((d) => d.source))].join(", "),
            };
        },
        { retry: false }
    );
}
export function useUpdateTracking() {
    const client = useQueryClient();
    const { canEdit, branch } = useAccess();
    return useMutation(
        async (change: (data: Database) => void) => {
            if (!canEdit) throw Error("ไม่มีสิทธิ์แก้ไขข้อมูล");
            const data = readData();
            const otherBranches = () =>
                JSON.stringify([...data.boxes, ...data.documents].filter((r) => r.branch !== branch));
            const before = branch !== undefined ? otherBranches() : undefined;
            change(data);
            if (before !== undefined && before !== otherBranches()) throw Error("ไม่สามารถแก้ไขข้อมูลต่างสาขาได้");
            sessionStorage.setItem(storageKey, JSON.stringify(data));
        },
        {
            onSuccess: () => client.invalidateQueries(queryKey),
            onError: (error: Error) => {
                swalError("บันทึกไม่สำเร็จ", error.message);
            },
        }
    );
}
export function removeBox(data: Database, box: BoxRecord) {
    data.boxes = data.boxes.filter((b) => b.id !== box.id);
    data.documents
        .filter((d) => d.boxId === box.id)
        .forEach((d) =>
            Object.assign(d, {
                boxId: undefined,
                employee: undefined,
                imported: undefined,
                outbound: undefined,
                dispatchType: undefined,
            })
        );
}
