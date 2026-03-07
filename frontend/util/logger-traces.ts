// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export class TraceCollector {
    private performanceTraces: Map<string, number> = new Map();
    private dataFlowTraces: Map<string, any[]> = new Map();

    captureStackTrace(error?: Error): string {
        if (error && error.stack) {
            return error.stack;
        }

        const err = new Error();
        return err.stack || "Stack trace unavailable";
    }

    startPerformanceTrace(label: string): string {
        const traceId = `${label}-${Date.now()}`;
        this.performanceTraces.set(traceId, performance.now());
        return traceId;
    }

    endPerformanceTrace(label: string): number {
        const traceId = Array.from(this.performanceTraces.keys()).find((id) => id.startsWith(label));

        if (!traceId) {
            console.warn(`Performance trace not found: ${label}`);
            return 0;
        }

        const start = this.performanceTraces.get(traceId);
        const duration = performance.now() - (start || 0);
        this.performanceTraces.delete(traceId);

        return Math.round(duration);
    }

    trackDataFlow(correlationId: string, data: any): void {
        if (!this.dataFlowTraces.has(correlationId)) {
            this.dataFlowTraces.set(correlationId, []);
        }

        this.dataFlowTraces.get(correlationId)!.push({
            timestamp: Date.now(),
            data: JSON.parse(JSON.stringify(data)),
        });
    }

    getDataFlowTrace(correlationId: string): any[] {
        return this.dataFlowTraces.get(correlationId) || [];
    }

    clearDataFlowTrace(correlationId: string): void {
        this.dataFlowTraces.delete(correlationId);
    }
}
