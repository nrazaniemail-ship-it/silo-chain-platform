import { useState } from "react";
import { Button, Space } from "antd";
import { FileExcelOutlined, FilePdfOutlined, FileWordOutlined } from "@ant-design/icons";
import { runExport, type TableData } from "./runExport.ts";

export type { TableData };
interface Props { title: string; getData: () => TableData | Promise<TableData> }

/** دکمه‌های خروجی Word / Excel / PDF برای یک جدول */
export function ExportButtons({ title, getData }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (kind: "doc" | "xls" | "pdf") => {
    setBusy(kind);
    try { await runExport(kind, title, await getData()); } finally { setBusy(null); }
  };
  return (
    <Space.Compact>
      <Button size="small" icon={<FileWordOutlined />} loading={busy === "doc"} onClick={() => run("doc")}>Word</Button>
      <Button size="small" icon={<FileExcelOutlined />} loading={busy === "xls"} onClick={() => run("xls")}>Excel</Button>
      <Button size="small" icon={<FilePdfOutlined />} loading={busy === "pdf"} onClick={() => run("pdf")}>PDF</Button>
    </Space.Compact>
  );
}
