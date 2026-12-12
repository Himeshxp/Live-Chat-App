package com.project.livechat.entity.conversation;

import com.project.livechat.entity.User;
import com.project.livechat.entity.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.livechat.chat.ChatMessageResponseDTO;
import com.project.livechat.chat.ChatRepo;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ConversationService {
    private final ConversationRepository conversationRepository;
    private final UserRepository userRepository;
    private final ChatRepo messages;

    @Transactional
    public ConversationResponseDTO getOrCreateConversation(String currentUser, String otherPublicId) {
        User participant1 = resolveUser(currentUser);
        User participant2 = userRepository.findByPublicId(otherPublicId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with publicId: " + otherPublicId));

        if (participant1.getId().equals(participant2.getId())) {
            throw new IllegalArgumentException("Cannot create a conversation with yourself.");
        }

        Conversation conversation = conversationRepository
                .findBetweenUsers(participant1.getId(), participant2.getId())
                .orElseGet(() -> conversationRepository.save(Conversation.builder()
                        .participant1(participant1)
                        .participant2(participant2)
                        .build()));

        var latest = messages.latestFor(List.of(conversation.getId())).stream()
                .findFirst().map(ChatMessageResponseDTO::from).orElse(null);
        return toResponse(conversation, latest);
    }

    @Transactional(readOnly = true)
    public List<ConversationResponseDTO> getConversationsForUser(String currentUser) {
        User user = resolveUser(currentUser);
        var chats = conversationRepository.findAllForUser(user.getId());
        if (chats.isEmpty()) return List.of();
        var ids = chats.stream().map(Conversation::getId).toList();
        var latest = messages.latestFor(ids).stream().collect(Collectors.toMap(
                m -> m.getConversation().getId(), ChatMessageResponseDTO::from));
        return chats.stream().map(c -> toResponse(c, latest.get(c.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public Conversation getConversationForMessage(Integer conversationId, String sender) {
        Conversation conversation = conversationRepository.findWithParticipantsById(conversationId)
                .orElseThrow(() -> new EntityNotFoundException("Conversation not found: " + conversationId));
        User user = resolveUser(sender);

        boolean participant = conversation.getParticipant1().getId().equals(user.getId())
                || conversation.getParticipant2().getId().equals(user.getId());
        if (!participant) {
            throw new IllegalArgumentException("User is not a participant in this conversation.");
        }
        return conversation;
    }

    public ConversationResponseDTO toResponse(Conversation conversation, ChatMessageResponseDTO latest) {
        return new ConversationResponseDTO(
                conversation.getId(),
                conversation.getParticipant1().getUsername(),
                conversation.getParticipant1().getPublicId(),
                conversation.getParticipant1().getAvatarColor(),   // Fix 4
                conversation.getParticipant2().getUsername(),
                conversation.getParticipant2().getPublicId(),
                conversation.getParticipant2().getAvatarColor(),   // Fix 4
                conversation.getCreatedAt(), latest
        );
    }

    private User resolveUser(String value) {
        return userRepository.findByEmail(value)
                .orElseThrow(() -> new EntityNotFoundException("Unknown user: " + value));
    }
}
