// FullCalendar 7 moveu a grade e os tipos públicos para o pacote React.
declare module "@fullcalendar/core" {
  export type * from "@fullcalendar/react";
  export type CalendarOptions = import("@fullcalendar/react").CalendarOptions & {
    buttonText?: Record<string, string>;
    buttonIcons?: boolean;
    buttonHints?: Record<string, string>;
  };
}
declare module "@fullcalendar/daygrid" {
  export { default } from "@fullcalendar/react/daygrid";
}
declare module "@tanstack/react-table" {
  export * from "arpoflow-table-v9";
  export { useReactTable, getCoreRowModel, getPaginationRowModel, getSortedRowModel, getFilteredRowModel, getExpandedRowModel, getGroupedRowModel } from "@tanstack/react-table-v8";
  import type * as V9 from "arpoflow-table-v9";
  import type * as V8 from "@tanstack/react-table-v8";
  // Os componentes antigos usam ColumnDef<Linha, any>. Na v9 o primeiro
  // parâmetro são os recursos da tabela e o segundo é o tipo da linha.
  export type ColumnDef<A, B = unknown, C = unknown> =
    0 extends (1 & B) ? V8.ColumnDef<A, B> :
    A extends V9.TableFeatures ? V9.ColumnDef<A, Extract<B, V9.RowData>, C> : V8.ColumnDef<A, B>;
}
