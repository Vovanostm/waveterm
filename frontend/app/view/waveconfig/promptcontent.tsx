// Copyright 2025, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { WaveConfigViewModel } from "@/app/view/waveconfig/waveconfig-model";
import { cn } from "@/util/util";
import { useAtom, useAtomValue } from "jotai";
import { memo, useCallback } from "react";

interface PromptContentProps {
    model: WaveConfigViewModel;
}

export const PromptContent = memo(({ model }: PromptContentProps) => {
    const [fileContent, setFileContent] = useAtom(model.fileContentAtom);
    const isLoading = useAtomValue(model.isLoadingAtom);
    const errorMessage = useAtomValue(model.errorMessageAtom);

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            setFileContent(e.target.value);
            model.markAsEdited();
        },
        [setFileContent, model]
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground">
                Loading...
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-destructive text-sm">{errorMessage}</div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full p-4 gap-3">
            <div className="text-sm text-muted-foreground">
                <p className="mb-2">
                    Customize Wave AI behavior by editing the system prompt below. Leave empty to use the default
                    optimized prompt (76% token reduction, Claude best practices).
                </p>
                <p className="text-xs">
                    File: <code className="text-foreground">~/.config/waveterm-dev/ai-system-prompt.txt</code>
                </p>
            </div>

            <textarea
                value={fileContent}
                onChange={handleChange}
                className={cn(
                    "flex-1 w-full p-3 rounded border border-border",
                    "bg-background text-foreground",
                    "font-mono text-sm leading-relaxed",
                    "resize-none outline-none",
                    "focus:border-accent focus:ring-1 focus:ring-accent",
                    "placeholder:text-muted-foreground"
                )}
                placeholder="Enter your custom system prompt here, or leave empty for defaults..."
                spellCheck={false}
            />

            <div className="text-xs text-muted-foreground space-y-1">
                <p>
                    <strong>Default prompt features:</strong> Positive framing, reasoning context, explicit
                    boundaries, 120 tokens (vs 500 original)
                </p>
                <p>
                    <strong>Save:</strong> Cmd+S (macOS) or Ctrl+S (Windows/Linux)
                </p>
            </div>
        </div>
    );
});

PromptContent.displayName = "PromptContent";
