// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { ILogger, Logger } from "./logger";
import { DEFAULT_LOGGER_CONFIG, LoggerConfig } from "./logger-config";

class LoggerFactory {
    private static instance: LoggerFactory;
    private loggers: Map<string, ILogger> = new Map();
    private globalConfig: LoggerConfig = DEFAULT_LOGGER_CONFIG;

    private constructor() {}

    static getInstance(): LoggerFactory {
        if (!LoggerFactory.instance) {
            LoggerFactory.instance = new LoggerFactory();
        }
        return LoggerFactory.instance;
    }

    setConfig(config: Partial<LoggerConfig>): void {
        this.globalConfig = {
            ...this.globalConfig,
            ...config,
        };
    }

    createLogger(namespace: string): ILogger {
        if (this.loggers.has(namespace)) {
            return this.loggers.get(namespace)!;
        }

        const logger = new Logger(namespace, this.globalConfig);
        this.loggers.set(namespace, logger);
        return logger;
    }

    getLogger(namespace: string): ILogger | undefined {
        return this.loggers.get(namespace);
    }

    getAllLoggers(): ILogger[] {
        return Array.from(this.loggers.values());
    }
}

export function createLogger(namespace: string): ILogger {
    return LoggerFactory.getInstance().createLogger(namespace);
}

export function setLoggerConfig(config: Partial<LoggerConfig>): void {
    LoggerFactory.getInstance().setConfig(config);
}
