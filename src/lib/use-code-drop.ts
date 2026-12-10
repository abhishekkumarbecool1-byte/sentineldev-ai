"use client";

import { useCallback, useState, type DragEvent } from "react";
import { MAX_CODE_LENGTH } from "@/lib/constants";

/**
 * Manages drag-and-drop source file ingestion for `CodeInputPanel`.
 */
export function useCodeFileDrop(
  onDropCodeFile: (content: string, filename: string) => void,
  onDropError: (message: string) => void
) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>): void => {
      event.preventDefault();
      if (!isDragging) setIsDragging(true);
    },
    [isDragging]
  );

  const handleDragLeave = useCallback(
    (event: DragEvent<HTMLDivElement>): void => {
      event.preventDefault();
      setIsDragging(false);
    },
    []
  );

  const handleDrop = useCallback(
    async (event: DragEvent<HTMLDivElement>): Promise<void> => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (!file) return;

      try {
        const content = await file.text();
        if (content.length > MAX_CODE_LENGTH) {
          onDropError(
            `Dropped file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`
          );
          return;
        }
        onDropCodeFile(content, file.name);
      } catch {
        onDropError("Could not read the dropped file.");
      }
    },
    [onDropCodeFile, onDropError]
  );

  return { isDragging, handleDragOver, handleDragLeave, handleDrop };
}
