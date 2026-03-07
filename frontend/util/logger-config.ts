// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type LogLevel = "debug" | "info" | "warn" | "error";
export type TraceType = "stack" | "performance" | "data-flow";

export interface RemoteLoggingConfig {
    enabled: boolean;
    endpoint?: string;
    batchSize?: number;
    flushInterval?: number;
}

export interface LoggerConfig {
    minLevel: LogLevel;
    enabled: boolean;
    namespaces?: string[];
    excludeNamespaces?: string[];
    remoteLogging?: RemoteLoggingConfig;
}

export interface LogEntry {
    timestamp: string;
    level: LogLevel;
    namespace: string;
    message: string;
    data?: any;
    stack?: string;
    correlationId?: string;
}

export const DEFAULT_LOGGER_CONFIG: LoggerConfig = {
    minLevel: "debug",
    enabled: true,
    remoteLogging: {
        enabled: false,
        batchSize: 50,
        flushInterval: 5000,
    },
};
