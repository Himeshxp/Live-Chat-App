package com.project.livechat.chat;


import java.time.Instant;

public record ChatMessageResponseDTO(
        Integer id,
        String sender,
        String senderPublicId,
        String content,
        MessageType type,
        Instant timestamp,
        Integer conversationId
) {
    public static ChatMessageResponseDTO from(ChatMessage message) {
        return new ChatMessageResponseDTO(
                message.getId(),
                message.getSender() == null ? "Unknown" : message.getSender().getUsername(),
                message.getSender() == null ? null    : message.getSender().getPublicId(),
                message.getContent(),
                message.getType() == null ? MessageType.CHAT : message.getType(),
                message.getTimestamp(),
                message.getConversation() == null ? null : message.getConversation().getId()
        );
    }
}
