# ADR: Display the Magpie Plus agent effort in chat

- Status: Accepted for implementation
- Date: 2026-12-01

## Context

The external gateway can override the thinking level that Pi stores for a conversation. Showing the saved level while the override is active makes the chat controls misleading. Changing a provider default cannot correct an existing conversation.

## Decision

Electron main owns a parameterless desktop IPC read, `pi-desktop/providers/magpie-effort`. It checks the Plus plugin's connected manifest and reads the agent's enumerated level from the local Magpie settings. The result is a level string or null. The renderer requests it for the plugin's local agent endpoint and uses it solely for presentation.

## Consequences

The session configuration and request paths keep their original inputs, so clearing the override exposes the user's own selection. The channel adds no plugin or MCP capability.
