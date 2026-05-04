"use client";

import { useCallback, useState } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";

interface FileDropzoneProps {
  onFile: (file: File) => void;
  busy?: boolean;
}

const ACCEPT = ".csv,.xlsx,.xls";
const ACCEPT_MIMES = [
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export default function FileDropzone({ onFile, busy }: FileDropzoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      setError(null);
      if (file.size > MAX_SIZE) {
        setError("Dosya 5 MB'ı aşamaz");
        return;
      }
      const okByName = /\.(csv|xlsx|xls)$/i.test(file.name);
      if (!okByName && !ACCEPT_MIMES.includes(file.type)) {
        setError("Yalnızca CSV veya Excel (.xlsx / .xls) dosyaları kabul edilir");
        return;
      }
      setFileInfo({ name: file.name, size: file.size });
      onFile(file);
    },
    [onFile]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div>
      <label
        htmlFor="file-dropzone-input"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 cursor-pointer transition-colors ${
          dragActive
            ? "border-emerald-400 bg-emerald-500/[0.06]"
            : "border-white/10 bg-[#0F172A] hover:border-emerald-500/40 hover:bg-emerald-500/[0.02]"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20 mb-4">
          <Upload className="h-6 w-6 text-emerald-300" />
        </div>
        <p className="text-sm font-semibold text-white">
          Dosyayı sürükleyip bırakın veya tıklayıp seçin
        </p>
        <p className="mt-1 text-xs text-slate-400">
          CSV, XLSX veya XLS · en fazla 5 MB · en fazla 5000 satır
        </p>
        <input
          id="file-dropzone-input"
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </label>

      {fileInfo && !error && (
        <div className="mt-3 flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] px-3 py-2">
          <FileSpreadsheet className="h-4 w-4 text-emerald-300" />
          <span className="text-sm text-white truncate flex-1">{fileInfo.name}</span>
          <span className="text-xs text-slate-400">
            {(fileInfo.size / 1024).toFixed(1)} KB
          </span>
        </div>
      )}
      {error && (
        <p className="mt-3 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}
