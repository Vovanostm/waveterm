// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { getSettingsKeyAtom } from "@/app/store/global";
import { useAtomValue } from "jotai";
import { useMemo } from "react";
import { getFilteredAIModeConfigs } from "../ai-utils";

export interface AIModeConfigWithMode extends AIModeConfigType {
    mode: string;
}

export interface ConfigSection {
    sectionName: string;
    configs: AIModeConfigWithMode[];
    isIncompatible?: boolean;
    noTelemetry?: boolean;
}

function computeCompatibleSections(
    currentMode: string,
    aiModeConfigs: Record<string, AIModeConfigType>,
    waveProviderConfigs: AIModeConfigWithMode[],
    otherProviderConfigs: AIModeConfigWithMode[]
): ConfigSection[] {
    const currentConfig = aiModeConfigs[currentMode];
    const allConfigs = [...waveProviderConfigs, ...otherProviderConfigs];

    if (!currentConfig) {
        return [{ sectionName: "Incompatible Modes", configs: allConfigs, isIncompatible: true }];
    }

    const currentSwitchCompat = currentConfig["ai:switchcompat"] || [];
    const compatibleConfigs: AIModeConfigWithMode[] = [{ ...currentConfig, mode: currentMode }];
    const incompatibleConfigs: AIModeConfigWithMode[] = [];

    if (currentSwitchCompat.length === 0) {
        allConfigs.forEach((config) => {
            if (config.mode !== currentMode) {
                incompatibleConfigs.push(config);
            }
        });
    } else {
        allConfigs.forEach((config) => {
            if (config.mode === currentMode) return;

            const configSwitchCompat = config["ai:switchcompat"] || [];
            const hasMatch = currentSwitchCompat.some((currentTag: string) => configSwitchCompat.includes(currentTag));

            if (hasMatch) {
                compatibleConfigs.push(config);
            } else {
                incompatibleConfigs.push(config);
            }
        });
    }

    const sections: ConfigSection[] = [];
    const compatibleSectionName = compatibleConfigs.length === 1 ? "Current" : "Compatible Modes";
    sections.push({ sectionName: compatibleSectionName, configs: compatibleConfigs });

    if (incompatibleConfigs.length > 0) {
        sections.push({ sectionName: "Incompatible Modes", configs: incompatibleConfigs, isIncompatible: true });
    }

    return sections;
}

function computeWaveCloudSections(
    waveProviderConfigs: AIModeConfigWithMode[],
    otherProviderConfigs: AIModeConfigWithMode[],
    telemetryEnabled: boolean
): ConfigSection[] {
    const sections: ConfigSection[] = [];

    if (waveProviderConfigs.length > 0) {
        sections.push({
            sectionName: "Wave AI Cloud",
            configs: waveProviderConfigs,
            noTelemetry: !telemetryEnabled,
        });
    }
    if (otherProviderConfigs.length > 0) {
        sections.push({ sectionName: "Custom", configs: otherProviderConfigs });
    }

    return sections;
}

export interface UseAIModeSectionsParams {
    compatibilityMode: boolean;
    currentMode: string;
    aiModeConfigs: Record<string, AIModeConfigType>;
    showCloudModes: boolean;
    inBuilder: boolean;
    hasPremium: boolean;
}

export function useAIModeSections({
    compatibilityMode,
    currentMode,
    aiModeConfigs,
    showCloudModes,
    inBuilder,
    hasPremium,
}: UseAIModeSectionsParams): ConfigSection[] {
    const telemetryEnabled = useAtomValue(getSettingsKeyAtom("telemetry:enabled")) ?? false;

    const { waveProviderConfigs, otherProviderConfigs } = getFilteredAIModeConfigs(
        aiModeConfigs,
        showCloudModes,
        inBuilder,
        hasPremium,
        currentMode
    );

    const sections = useMemo(
        () =>
            compatibilityMode
                ? computeCompatibleSections(currentMode, aiModeConfigs, waveProviderConfigs, otherProviderConfigs)
                : computeWaveCloudSections(waveProviderConfigs, otherProviderConfigs, telemetryEnabled),
        [compatibilityMode, currentMode, aiModeConfigs, waveProviderConfigs, otherProviderConfigs, telemetryEnabled]
    );

    return sections;
}
