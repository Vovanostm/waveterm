// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { isDev } from "./isdev";
import { LogEntry, LoggerConfig, LogLevel, TraceType } from "./logger-config";
import { RemoteLogger } from "./logger-remote";
import { TraceCollector } from "./logger-traces";

export interface ILogger {
    debug(message: string, data?: any): void;
    info(message: string, data?: any): void;
    warn(message: string, data?: any): void;
    error(message: string, error?: Error, data?: any): void;
    trace(type: TraceType, data: any): void;
    group(label: string): void;
    groupEnd(): void;
    time(label: string): void;
    timeEnd(label: string): void;
}

export class Logger implements ILogger {
    private namespace: string;
    private config: LoggerConfig;
    private traceCollector: TraceCollector;
    private remoteLogger?: RemoteLogger;
    private timers: Map<string, number> = new Map();

    constructor(namespace: string, config: LoggerConfig) {
        this.namespace = namespace;
        this.config = config;
        this.traceCollector = new TraceCollector();

        if (config.remoteLogging?.enabled) {
            this.remoteLogger = new RemoteLogger(config.remoteLogging);
        }
    }

    private shouldLog(level: LogLevel): boolean {
        if (!isDev() && level === "debug") return false;

        const levels: LogLevel[] = ["debug", "info", "warn", "error"];
        const currentLevelIndex = levels.indexOf(this.config.minLevel || "debug");
        const messageLevelIndex = levels.indexOf(level);

        return messageLevelIndex >= currentLevelIndex;
    }

    private formatMessage(level: LogLevel, message: string, data?: any): string {
        const emoji = {
            debug: "🐛",
            info: "ℹ️",
            warn: "⚠️",
            error: "❌",
        }[level];

        const prefix = `[${this.namespace}] ${emoji}`;

        let formatted = `${prefix} ${message}`;

        if (data) {
            formatted += ` ${JSON.stringify(data, null, 2)}`;
        }

        return formatted;
    }

    private log(level: LogLevel, message: string, error?: Error, data?: any): void {
        if (!this.shouldLog(level)) return;

        const formatted = this.formatMessage(level, message, data);
        const logEntry: LogEntry = {
            timestamp: new Date().toISOString(),
            level,
            namespace: this.namespace,
            message,
            data,
            stack: error?.stack,
        };

        if (isDev()) {
            const consoleMethod = console[level] || console.log;
            if (error) {
                consoleMethod(formatted, error);
            } else {
                consoleMethod(formatted);
            }
        }

        if (this.remoteLogger && this.config.remoteLogging?.enabled) {
            this.remoteLogger.send(logEntry);
        }
    }

    debug(message: string, data?: any): void {
        this.log("debug", message, undefined, data);
    }

    info(message: string, data?: any): void {
        this.log("info", message, undefined, data);
    }

    warn(message: string, data?: any): void {
        this.log("warn", message, undefined, data);
    }

    error(message: string, error?: Error, data?: any): void {
        const enhancedData = {
            ...data,
            stack: error ? this.traceCollector.captureStackTrace(error) : undefined,
        };
        this.log("error", message, error, enhancedData);
    }

    trace(type: TraceType, data: any): void {
        switch (type) {
            case "stack": {
                const stack = this.traceCollector.captureStackTrace();
                this.debug("Stack trace", { stack });
                break;
            }
            case "performance": {
                if (data.start) {
                    const traceId = this.traceCollector.startPerformanceTrace(data.label);
                    this.debug(`⏱️ Performance trace started: ${data.label}`, { traceId });
                } else if (data.end) {
                    const duration = this.traceCollector.endPerformanceTrace(data.label);
                    this.info(`⏱️ ${data.label} took ${duration}ms`);
                }
                break;
            }
            case "data-flow":
                this.traceCollector.trackDataFlow(data.correlationId, data);
                this.debug("📊 Data flow", data);
                break;
        }
    }

    group(label: string): void {
        if (isDev()) {
            console.group(`[${this.namespace}] ${label}`);
        }
    }

    groupEnd(): void {
        if (isDev()) {
            console.groupEnd();
        }
    }

    time(label: string): void {
        this.timers.set(label, performance.now());
        if (isDev()) {
            console.time(`[${this.namespace}] ${label}`);
        }
    }

    timeEnd(label: string): void {
        const start = this.timers.get(label);
        if (start) {
            const duration = performance.now() - start;
            this.info(`⏱️ ${label} took ${duration.toFixed(2)}ms`);
            this.timers.delete(label);
        }
        if (isDev()) {
            console.timeEnd(`[${this.namespace}] ${label}`);
        }
    }
}
