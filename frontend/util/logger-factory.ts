// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { ILogger } from "./logger";
import type { LoggerConfig, TraceType } from "./logger-config";

export function createLogger(namespace: string): ILogger {
    return new SimpleLogger(namespace);
}

export function setLoggerConfig(config: Partial<LoggerConfig>): void {
    const state = getLoggerState();
    Object.assign(state.globalConfig, config);
}

export function getLogger(namespace: string): ILogger | undefined {
    return getLoggerState().loggers.get(namespace);
}

export function getAllLoggers(): ILogger[] {
    return Array.from(getLoggerState().loggers.values());
}

interface LoggerState {
    loggers: Map<string, ILogger>;
    globalConfig: LoggerConfig;
}

function getLoggerState(): LoggerState {
    const globalThis_any = globalThis as any;
    if (!globalThis_any.__waveLoggerState) {
        globalThis_any.__waveLoggerState = {
            loggers: new Map<string, ILogger>(),
            globalConfig: {
                minLevel: "debug",
                enabled: true,
                remoteLogging: {
                    enabled: false,
                    batchSize: 50,
                    flushInterval: 5000,
                },
            },
        };
    }
    return globalThis_any.__waveLoggerState;
}

class SimpleLogger implements ILogger {
    private namespace: string;

    constructor(namespace: string) {
        this.namespace = namespace;
    }

    private format(level: string, message: string): string {
        const timestamp = new Date().toISOString();
        return `${timestamp} [${this.namespace}] [${level.toUpperCase()}] ${message}`;
    }

    debug(message: string, data?: any): void {
        console.debug(this.format("debug", message), data ?? "");
    }
    info(message: string, data?: any): void {
        console.info(this.format("info", message), data ?? "");
    }
    warn(message: string, data?: any): void {
        console.warn(this.format("warn", message), data ?? "");
    }
    error(message: string, error?: Error, data?: any): void {
        console.error(this.format("error", message), error ?? "", data ?? "");
    }
    trace(type: TraceType, data: any): void {
        console.debug(this.format("trace", `[${type}]`), data);
    }
    group(label: string): void {
        console.group(label);
    }
    groupEnd(): void {
        console.groupEnd();
    }
    time(label: string): void {
        console.time(label);
    }
    timeEnd(label: string): void {
        console.timeEnd(label);
    }
}
