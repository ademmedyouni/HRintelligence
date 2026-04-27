import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, FileText, X } from "lucide-react";
import clsx from "clsx";

export default function CVDropzone({ files, setFiles, disabled }) {
  const onDrop = useCallback(
    (accepted) => {
      setFiles((prev) => {
        const existingNames = new Set(prev.map((f) => f.name));
        const newFiles = accepted.filter((f) => !existingNames.has(f.name));
        return [...prev, ...newFiles];
      });
    },
    [setFiles]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    disabled,
    multiple: true,
  });

  const removeFile = (name) => setFiles((prev) => prev.filter((f) => f.name !== name));

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={clsx(
          "cursor-pointer rounded-[28px] border-2 border-dashed p-8 text-center transition-all duration-200",
          isDragActive
            ? "border-cyan-400 bg-cyan-400/8 shadow-[0_0_0_4px_rgba(56,189,248,0.08)]"
            : "border-white/12 bg-white/[0.03] hover:border-cyan-400/40 hover:bg-white/[0.05]",
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        <input {...getInputProps()} />
        <UploadCloud
          size={36}
          className={clsx(
            "mx-auto mb-3 transition-colors",
            isDragActive ? "text-cyan-300" : "text-slate-500"
          )}
        />
        {isDragActive ? (
          <p className="font-medium text-cyan-300">Drop CV PDFs here...</p>
        ) : (
          <>
            <p className="mb-1 font-medium text-slate-200">
              Drag and drop CV PDFs here
            </p>
            <p className="text-sm text-slate-500">or click to browse files</p>
          </>
        )}
      </div>

      {files.length > 0 && (
        <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
          {files.map((f) => (
            <div
              key={f.name}
              className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-3"
            >
              <FileText size={15} className="shrink-0 text-cyan-300" />
              <span className="flex-1 truncate text-sm text-slate-300">{f.name}</span>
              <span className="shrink-0 text-xs font-mono text-slate-500">
                {(f.size / 1024).toFixed(0)} KB
              </span>
              <button
                onClick={() => removeFile(f.name)}
                className="text-slate-600 transition-colors hover:text-rose-400"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
