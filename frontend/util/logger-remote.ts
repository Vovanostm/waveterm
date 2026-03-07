// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/app/store/global";
import { LogEntry, RemoteLoggingConfig } from "./logger-config";

export class RemoteLogger {
    private config: RemoteLoggingConfig;
    private queue: LogEntry[] = [];
    private flushTimer?: number;

    constructor(config: RemoteLoggingConfig) {
        this.config = config;
        this.startFlushTimer();
    }

    send(logEntry: LogEntry): void {
        this.queue.push(logEntry);

        if (this.queue.length >= (this.config.batchSize || 50)) {
            this.flush();
        }
    }

    private startFlushTimer(): void {
        const interval = this.config.flushInterval || 5000;
        this.flushTimer = window.setInterval(() => {
            if (this.queue.length > 0) {
                this.flush();
            }
        }, interval);
    }

    async flush(): Promise<void> {
        if (this.queue.length === 0) return;

        const batch = this.queue.splice(0, this.queue.length);

        try {
            await getApi().sendLog(
                JSON.stringify({
                    type: "batch-logs",
                    count: batch.length,
                    entries: batch,
                })
            );
        } catch (error) {
            console.error("Failed to send remote logs:", error);
            this.queue.unshift(...batch);
        }
    }

    destroy(): void {
        if (this.flushTimer) {
            clearInterval(this.flushTimer);
        }
        this.flush();
    }
}
