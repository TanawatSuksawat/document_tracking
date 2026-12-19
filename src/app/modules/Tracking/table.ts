import { MUIDataTableOptions } from "mui-datatables";
import { useSearch } from "../../api/tracking.query";

export function tableOptions(
    rows: { id: string }[],
    { page, setPage, selected, select }: ReturnType<typeof useSearch>,
    field: string
): MUIDataTableOptions {
    const ids = rows.map((r) => r.id);
    return {
        elevation: 0,
        responsive: "standard",
        selectableRows: "multiple",
        selectToolbarPlacement: "none",
        sortOrder: { name: field, direction: page.ascendingOrder ? "asc" : "desc" },
        rowsSelected: ids.flatMap((id, index) => (selected.includes(id) ? [index] : [])),
        onRowSelectionChange: (_, all) =>
            select((current) => [...current.filter((id) => !ids.includes(id)), ...all.map((s) => ids[s.dataIndex])]),
        onChangeRowsPerPage: (recordsPerPage) => setPage((current) => ({ ...current, page: 1, recordsPerPage })),
    };
}
