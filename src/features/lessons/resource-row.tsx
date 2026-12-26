import type { ReactNode } from "react";
import { formatSize } from "@/lib/text";
import { fileTypeLabel } from "./schemas";

export type Resource = { id: string; file_name: string; mime_type: string; size_bytes: number };

export function ResourceRow({ resource, children }: { resource: Resource; children: ReactNode }) {
  return (
    <li className="flex flex-col items-start gap-2 border-t border-border py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="font-bold">{resource.file_name}</p>
        <p className="text-small text-muted">{fileTypeLabel(resource.mime_type)}, {formatSize(resource.size_bytes)}</p>
      </div>
      {children}
    </li>
  );
}
