"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { type CsvColumn, exportRowsAsCsv } from "./export-csv";

export function ExportCsvButton<T>({
  filename,
  rows,
  columns,
  disabled,
  label = "Exporter CSV",
  className,
}: {
  filename: string;
  rows: T[];
  columns: CsvColumn<T>[];
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn("gap-2", className)}
      disabled={disabled || rows.length === 0}
      onClick={() => exportRowsAsCsv(filename, rows, columns)}
    >
      <Download className="h-3.5 w-3.5" aria-hidden />
      {label}
    </Button>
  );
}
