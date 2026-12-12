package com.project.livechat;

import com.project.livechat.chat.ChatMessage;
import com.project.livechat.chat.ChatMessageResponseDTO;
import com.project.livechat.chat.ChatRepo;
import com.project.livechat.chat.ChatService;
import com.project.livechat.entity.conversation.ConversationService;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ChatHistoryTests {
    private final ChatRepo repo = mock(ChatRepo.class);
    private final ConversationService conversations = mock(ConversationService.class);
    private final ChatService service = new ChatService(repo, conversations);

    @Test
    void historyReturnsBoundedPagesInDisplayOrderWithStableIds() {
        var rows = new ArrayList<>(List.of(
                ChatMessage.builder().id(7).build(),
                ChatMessage.builder().id(6).build()));
        when(repo.findByConversationIdOrderByIdDesc(2, PageRequest.of(1, 40))).thenReturn(rows);
        var messages = service.getMessagesForConversation(2, "member@example.test", 1);
        assertEquals(List.of(6, 7), messages.stream().map(ChatMessageResponseDTO::id).toList());
        verify(conversations).getConversationForMessage(2, "member@example.test");
    }

    @Test
    void rejectsNonParticipantsBeforeFetchingHistory() {
        when(conversations.getConversationForMessage(2, "other@example.test"))
                .thenThrow(IllegalArgumentException.class);
        assertThrows(IllegalArgumentException.class,
                () -> service.getMessagesForConversation(2, "other@example.test", 0));
        verifyNoInteractions(repo);
    }
}
