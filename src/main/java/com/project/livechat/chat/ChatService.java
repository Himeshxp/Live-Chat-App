package com.project.livechat.chat;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.data.domain.PageRequest;
import java.util.Collections;
import java.time.Instant;
import java.util.List;

@RequiredArgsConstructor
@Service
public class ChatService {

    private final ChatRepo repo;
    private final com.project.livechat.entity.conversation.ConversationService conversationService;

    public ChatMessage saveChatMessage(ChatMessage message) {
        if (message.getTimestamp() == null) {
            message.setTimestamp(Instant.now());
        }
        return repo.save(message);
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponseDTO> getMessagesForConversation(Integer conversationId, String currentUser, int page) {
        conversationService.getConversationForMessage(conversationId, currentUser);
        var messages = repo.findByConversationIdOrderByIdDesc(conversationId, PageRequest.of(page, 40));
        Collections.reverse(messages);
        return messages
                .stream()
                .map(ChatMessageResponseDTO::from)
                .toList();
    }
}
