// Copyright 2025, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { createLogger } from "@/util/logger-factory";
import React, { ReactNode } from "react";

const log = createLogger("WAVE:Element:ErrorBoundary");

export class ErrorBoundary extends React.Component<
    { children: ReactNode; fallback?: React.ReactElement & { error?: Error } },
    { error: Error }
> {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        log.error("ErrorBoundary caught an error", error, { errorInfo });
        this.setState({ error: error });
    }

    render() {
        const { fallback } = this.props;
        const { error } = this.state;
        if (error) {
            if (fallback != null) {
                return React.cloneElement(fallback as any, { error });
            }
            const errorMsg = `Error: ${error?.message}\n\n${error?.stack}`;
            return <pre className="error-boundary">{errorMsg}</pre>;
        } else {
            return <>{this.props.children}</>;
        }
    }
}

export class NullErrorBoundary extends React.Component<
    { children: React.ReactNode; debugName?: string },
    { hasError: boolean }
> {
    constructor(props: { children: React.ReactNode; debugName?: string }) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        log.error("NullErrorBoundary caught error", error, { debugName: this.props.debugName, info });
    }

    render() {
        if (this.state.hasError) {
            return null;
        }
        return this.props.children;
    }
}
