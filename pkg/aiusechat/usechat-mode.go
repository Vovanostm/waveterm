// Copyright 2025, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package aiusechat

import (
	"fmt"
	"log"
	"os"
	"regexp"
	"strings"

	"github.com/wavetermdev/waveterm/pkg/aiusechat/aiutil"
	"github.com/wavetermdev/waveterm/pkg/aiusechat/uctypes"
	"github.com/wavetermdev/waveterm/pkg/wconfig"
	"github.com/wavetermdev/waveterm/pkg/wps"
)

var AzureResourceNameRegex = regexp.MustCompile(`^[a-z0-9]([a-z0-9-]*[a-z0-9])?$`)

const (
	OpenAIResponsesEndpoint        = "https://api.openai.com/v1/responses"
	OpenAIChatEndpoint             = "https://api.openai.com/v1/chat/completions"
	OpenRouterChatEndpoint         = "https://openrouter.ai/api/v1/chat/completions"
	NanoGPTChatEndpoint            = "https://nano-gpt.com/api/v1/chat/completions"
	GroqChatEndpoint               = "https://api.groq.com/openai/v1/chat/completions"
	AzureLegacyEndpointTemplate    = "https://%s.openai.azure.com/openai/deployments/%s/chat/completions?api-version=%s"
	AzureResponsesEndpointTemplate = "https://%s.openai.azure.com/openai/v1/responses"
	AzureChatEndpointTemplate      = "https://%s.openai.azure.com/openai/v1/chat/completions"
	GoogleGeminiEndpointTemplate   = "https://generativelanguage.googleapis.com/v1beta/models/%s:streamGenerateContent"

	AzureLegacyDefaultAPIVersion = "2025-04-01-preview"

	OpenAIAPITokenSecretName      = "OPENAI_KEY"
	OpenRouterAPITokenSecretName  = "OPENROUTER_KEY"
	NanoGPTAPITokenSecretName     = "NANOGPT_KEY"
	GroqAPITokenSecretName        = "GROQ_KEY"
	AzureOpenAIAPITokenSecretName = "AZURE_OPENAI_KEY"
	GoogleAIAPITokenSecretName    = "GOOGLE_AI_KEY"
)

func resolveAIMode(requestedMode string, premium bool) (string, *wconfig.AIModeConfigType, error) {
	mode := requestedMode

	config, err := getAIModeConfig(mode)
	if err != nil {
		return "", nil, err
	}

	if config.WaveAICloud && !premium {
		mode = uctypes.AIModeQuick
		config, err = getAIModeConfig(mode)
		if err != nil {
			return "", nil, err
		}
	}

	return mode, config, nil
}

func applyProviderDefaults(config *wconfig.AIModeConfigType) {
	if config.Provider == uctypes.AIProvider_Wave {
		config.WaveAICloud = true
		if config.Endpoint == "" {
			config.Endpoint = uctypes.DefaultAIEndpoint
			if os.Getenv(uctypes.WaveAIEndpointEnvName) != "" {
				config.Endpoint = os.Getenv(uctypes.WaveAIEndpointEnvName)
			}
		}
	}
	if config.Provider == uctypes.AIProvider_OpenAI {
		if config.APIType == "" {
			config.APIType = getOpenAIAPIType(config.Model)
		}
		if config.Endpoint == "" {
			switch config.APIType {
			case uctypes.APIType_OpenAIResponses:
				config.Endpoint = OpenAIResponsesEndpoint
			case uctypes.APIType_OpenAIChat:
				config.Endpoint = OpenAIChatEndpoint
			default:
				config.Endpoint = OpenAIChatEndpoint
			}
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = OpenAIAPITokenSecretName
		}
		if len(config.Capabilities) == 0 {
			if isO1Model(config.Model) {
				config.Capabilities = []string{}
			} else {
				config.Capabilities = []string{uctypes.AICapabilityTools, uctypes.AICapabilityImages, uctypes.AICapabilityPdfs}
			}
		}
	}
	if config.Provider == uctypes.AIProvider_OpenRouter {
		if config.APIType == "" {
			config.APIType = uctypes.APIType_OpenAIChat
		}
		if config.Endpoint == "" {
			config.Endpoint = OpenRouterChatEndpoint
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = OpenRouterAPITokenSecretName
		}
	}
	if config.Provider == uctypes.AIProvider_NanoGPT {
		if config.APIType == "" {
			config.APIType = uctypes.APIType_OpenAIChat
		}
		if config.Endpoint == "" {
			config.Endpoint = NanoGPTChatEndpoint
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = NanoGPTAPITokenSecretName
		}
	}
	if config.Provider == uctypes.AIProvider_Groq {
		if config.APIType == "" {
			config.APIType = uctypes.APIType_OpenAIChat
		}
		if config.Endpoint == "" {
			config.Endpoint = GroqChatEndpoint
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = GroqAPITokenSecretName
		}
	}
	if config.Provider == uctypes.AIProvider_AzureLegacy {
		if config.AzureAPIVersion == "" {
			config.AzureAPIVersion = AzureLegacyDefaultAPIVersion
		}
		if config.Endpoint == "" && isValidAzureResourceName(config.AzureResourceName) && config.AzureDeployment != "" {
			config.Endpoint = fmt.Sprintf(AzureLegacyEndpointTemplate,
				config.AzureResourceName, config.AzureDeployment, config.AzureAPIVersion)
		}
		if config.APIType == "" {
			config.APIType = uctypes.APIType_OpenAIChat
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = AzureOpenAIAPITokenSecretName
		}
	}
	if config.Provider == uctypes.AIProvider_Azure {
		if config.AzureAPIVersion == "" {
			config.AzureAPIVersion = "v1" // purely informational for now
		}
		if config.APIType == "" {
			config.APIType = getAzureAPIType(config.Model)
		}
		if config.Endpoint == "" && isValidAzureResourceName(config.AzureResourceName) && isAzureAPIType(config.APIType) {
			switch config.APIType {
			case uctypes.APIType_OpenAIResponses:
				config.Endpoint = fmt.Sprintf(AzureResponsesEndpointTemplate, config.AzureResourceName)
			case uctypes.APIType_OpenAIChat:
				config.Endpoint = fmt.Sprintf(AzureChatEndpointTemplate, config.AzureResourceName)
			}
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = AzureOpenAIAPITokenSecretName
		}
	}
	if config.Provider == uctypes.AIProvider_Google {
		if config.APIType == "" {
			config.APIType = uctypes.APIType_GoogleGemini
		}
		if config.Endpoint == "" && config.Model != "" {
			config.Endpoint = fmt.Sprintf(GoogleGeminiEndpointTemplate, config.Model)
		}
		if config.APITokenSecretName == "" {
			config.APITokenSecretName = GoogleAIAPITokenSecretName
		}
		if len(config.Capabilities) == 0 {
			config.Capabilities = []string{uctypes.AICapabilityTools, uctypes.AICapabilityImages, uctypes.AICapabilityPdfs}
		}
	}
	if config.APIType == "" {
		config.APIType = uctypes.APIType_OpenAIChat
	}
}

func isAzureAPIType(apiType string) bool {
	return apiType == uctypes.APIType_OpenAIChat || apiType == uctypes.APIType_OpenAIResponses
}

func getOpenAIAPIType(model string) string {
	if isLegacyOpenAIModel(model) {
		return uctypes.APIType_OpenAIChat
	}
	// All newer OpenAI models support openai-responses API:
	// gpt-5*, gpt-4.1*, o1*, o3*, and any future models
	return uctypes.APIType_OpenAIResponses
}

func getAzureAPIType(model string) string {
	if isNewOpenAIModel(model) {
		return uctypes.APIType_OpenAIResponses
	}
	return uctypes.APIType_OpenAIChat
}

func isNewOpenAIModel(model string) bool {
	if model == "" {
		return false
	}
	newPrefixes := []string{"gpt-6", "gpt-5", "gpt-4.1", "o1", "o3"}
	for _, prefix := range newPrefixes {
		if aiutil.CheckModelPrefix(model, prefix) {
			return true
		}
	}
	if aiutil.CheckModelSubPrefix(model, "gpt-5.") || aiutil.CheckModelSubPrefix(model, "gpt-6.") {
		return true
	}
	return false
}

func isLegacyOpenAIModel(model string) bool {
	if model == "" {
		return false
	}
	legacyPrefixes := []string{"gpt-4o", "gpt-3.5", "gpt-oss"}
	for _, prefix := range legacyPrefixes {
		if aiutil.CheckModelPrefix(model, prefix) {
			return true
		}
	}
	return false
}

func isO1Model(model string) bool {
	if model == "" {
		return false
	}
	o1Prefixes := []string{"o1", "o1-mini"}
	for _, prefix := range o1Prefixes {
		if aiutil.CheckModelPrefix(model, prefix) {
			return true
		}
	}
	return false
}

func isValidAzureResourceName(name string) bool {
	if name == "" || len(name) > 63 {
		return false
	}
	return AzureResourceNameRegex.MatchString(name)
}

func getAIModeConfig(aiMode string) (*wconfig.AIModeConfigType, error) {
	fullConfig := wconfig.GetWatcher().GetFullConfig()
	config, ok := fullConfig.WaveAIModes[aiMode]
	if !ok {
		return nil, fmt.Errorf("invalid AI mode: %s", aiMode)
	}

	applyProviderDefaults(&config)
	return &config, nil
}

func InitAIModeConfigWatcher() {
	watcher := wconfig.GetWatcher()
	watcher.RegisterUpdateHandler(handleConfigUpdate)
	log.Printf("AI mode config watcher initialized\n")
}

func handleConfigUpdate(fullConfig wconfig.FullConfigType) {
	log.Printf("Config update received, computing resolved AI mode configs...")
	log.Printf("Total AI modes in config: %d", len(fullConfig.WaveAIModes))
	if fullConfig.WaveAIDefaults != nil {
		log.Printf("Global AI defaults present")
	}
	resolvedConfigs := ComputeResolvedAIModeConfigs(fullConfig)
	log.Printf("Resolved %d AI mode configs", len(resolvedConfigs))
	broadcastAIModeConfigs(resolvedConfigs)
	log.Printf("AI mode configs broadcast complete")
}

func deepMergeAIModeConfigs(base, override wconfig.AIModeConfigType) wconfig.AIModeConfigType {
	result := base

	if override.DisplayName != "" {
		result.DisplayName = override.DisplayName
	}
	if override.DisplayIcon != "" {
		result.DisplayIcon = override.DisplayIcon
	}
	if override.DisplayDescription != "" {
		result.DisplayDescription = override.DisplayDescription
	}
	if override.Provider != "" {
		result.Provider = override.Provider
	}
	if override.APIType != "" {
		result.APIType = override.APIType
	}
	if override.Model != "" {
		result.Model = override.Model
	}
	if override.ThinkingLevel != "" {
		result.ThinkingLevel = override.ThinkingLevel
	}
	if override.Verbosity != "" {
		result.Verbosity = override.Verbosity
	}
	if override.Endpoint != "" {
		result.Endpoint = override.Endpoint
	}
	if override.ProxyURL != "" {
		result.ProxyURL = override.ProxyURL
	}
	if override.AzureAPIVersion != "" {
		result.AzureAPIVersion = override.AzureAPIVersion
	}
	if override.APIToken != "" {
		result.APIToken = override.APIToken
	}
	if override.APITokenSecretName != "" {
		result.APITokenSecretName = override.APITokenSecretName
	}
	if override.AzureResourceName != "" {
		result.AzureResourceName = override.AzureResourceName
	}
	if override.AzureDeployment != "" {
		result.AzureDeployment = override.AzureDeployment
	}

	if override.DisplayOrder != 0 {
		result.DisplayOrder = override.DisplayOrder
	}

	if len(override.Capabilities) > 0 {
		result.Capabilities = override.Capabilities
	}
	if len(override.SwitchCompat) > 0 {
		result.SwitchCompat = override.SwitchCompat
	}

	if override.WaveAICloud {
		result.WaveAICloud = override.WaveAICloud
	}
	if override.WaveAIPremium {
		result.WaveAIPremium = override.WaveAIPremium
	}

	result.Extends = ""

	return result
}

func resolveConfigWithInheritance(
	modeName string,
	configs map[string]wconfig.AIModeConfigType,
	visited map[string]bool,
) (wconfig.AIModeConfigType, error) {
	if visited[modeName] {
		return wconfig.AIModeConfigType{}, fmt.Errorf("circular inheritance detected: %s", modeName)
	}

	config, exists := configs[modeName]
	if !exists {
		return wconfig.AIModeConfigType{}, fmt.Errorf("config not found: %s", modeName)
	}

	result := config

	if config.Extends != "" {
		visited[modeName] = true
		defer delete(visited, modeName)

		baseConfig, err := resolveConfigWithInheritance(config.Extends, configs, visited)
		if err != nil {
			return wconfig.AIModeConfigType{}, err
		}

		result = deepMergeAIModeConfigs(baseConfig, result)
	}

	return result, nil
}

func ComputeResolvedAIModeConfigs(fullConfig wconfig.FullConfigType) map[string]wconfig.AIModeConfigType {
	log.Printf("Computing resolved AI mode configs...")
	resolvedConfigs := make(map[string]wconfig.AIModeConfigType)

	for modeName, modeConfig := range fullConfig.WaveAIModes {
		if strings.HasPrefix(modeName, "_") {
			log.Printf("Skipping base config: %s", modeName)
			continue
		}

		log.Printf("Processing AI mode: %s", modeName)
		resolved := modeConfig

		if fullConfig.WaveAIDefaults != nil {
			log.Printf("  Applying global defaults to %s", modeName)
			resolved = deepMergeAIModeConfigs(*fullConfig.WaveAIDefaults, resolved)
		}

		if resolved.Extends != "" {
			log.Printf("  Mode %s extends: %s", modeName, resolved.Extends)
			visited := make(map[string]bool)
			inherited, err := resolveConfigWithInheritance(modeName, fullConfig.WaveAIModes, visited)
			if err != nil {
				log.Printf("  ERROR resolving config %s: %v", modeName, err)
			} else {
				log.Printf("  Inheritance resolved successfully for %s", modeName)
				resolved = inherited
			}
		}

		applyProviderDefaults(&resolved)
		log.Printf("  Mode %s resolved: provider=%s, model=%s", modeName, resolved.Provider, resolved.Model)
		resolvedConfigs[modeName] = resolved
	}

	log.Printf("Computed %d resolved AI mode configs", len(resolvedConfigs))
	return resolvedConfigs
}

func broadcastAIModeConfigs(configs map[string]wconfig.AIModeConfigType) {
	modelNames := make([]string, 0, len(configs))
	for name := range configs {
		modelNames = append(modelNames, name)
	}
	log.Printf("[AI:Config] 📡 Broadcasting %d AI mode configs: %v", len(configs), modelNames)
	
	update := wconfig.AIModeConfigUpdate{
		Configs: configs,
	}
	
	wps.Broker.Publish(wps.WaveEvent{
		Event: wps.Event_AIModeConfig,
		Data:  update,
	})
	
	log.Printf("[AI:Config] ✅ Broadcast complete")
}
