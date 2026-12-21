import {
  createGrid,
  ModuleRegistry,
  ClientSideRowModelModule,
  TextEditorModule,
  TextFilterModule,
  RowApiModule,
  RenderApiModule,
  CellStyleModule,
} from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";
ModuleRegistry.registerModules([
  ClientSideRowModelModule,
  TextEditorModule,
  TextFilterModule,
  RowApiModule,
  RenderApiModule,
  CellStyleModule,
]);
export function mount(element, rows, selected, validate) {
  const records = rows.slice(1).map((cells, i) => ({ cells, number: i + 1 }));
  let grid;
  function refresh() {
    const seen = new Set();
    for (const row of records) {
      const value = row.cells[selected()].trim().toLowerCase();
      row.status = !/^[a-z0-9][^@\s]*@[^@\s]+\.[^@\s]+$/i.test(value)
        ? "Invalid"
        : seen.has(value)
          ? "Duplicate"
          : "Ready";
      if (row.status === "Ready") seen.add(value);
    }
    if (grid) {
      grid.refreshCells({ force: true });
      grid.onFilterChanged();
    }
  }
  refresh();
  grid = createGrid(element, {
    theme: "legacy",
    rowData: records,
    animateRows: !matchMedia("(prefers-reduced-motion:reduce)").matches,
    getRowId: (p) => String(p.data.number),
    stopEditingWhenCellsLoseFocus: true,
    defaultColDef: {
      resizable: true,
      sortable: true,
      filter: "agTextColumnFilter",
      cellDataType: false,
    },
    columnDefs: [
      { headerName: "#", field: "number", width: 74, filter: false },
      {
        headerName: "Check",
        field: "status",
        width: 143,
        cellClassRules: {
          invalid: (p) => p.value === "Invalid",
          duplicate: (p) => p.value === "Duplicate",
          valid: (p) => p.value === "Ready",
        },
      },
      ...rows[0].map((header, i) => ({
        headerName: header || "Column " + (i + 1),
        colId: "field" + i,
        editable: true,
        minWidth: 170,
        flex: 1,
        cellEditor: "agTextCellEditor",
        cellEditorParams: { maxLength: 5000000 },
        valueGetter: (p) => p.data.cells[i],
        valueSetter: (p) => {
          const next = String(p.newValue ?? "");
          if (next === p.data.cells[i]) return false;
          p.data.cells[i] = next;
          return true;
        },
      })),
    ],
    onCellValueChanged: () => {
      validate();
      refresh();
    },
  });
  return { destroy: () => grid.destroy(), refresh };
}
