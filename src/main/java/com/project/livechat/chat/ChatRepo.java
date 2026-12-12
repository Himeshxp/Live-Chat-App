package com.project.livechat.chat;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import org.springframework.data.domain.Pageable;

@Repository
public interface ChatRepo extends JpaRepository<ChatMessage,Integer> {

    @EntityGraph(attributePaths = "sender")
    List<ChatMessage> findByConversationIdOrderByIdDesc(Integer conversationId, Pageable page);
    @EntityGraph(attributePaths = "sender")
    @Query("""
            select m from ChatMessage m where m.id in (
                select max(recent.id) from ChatMessage recent
                where recent.conversation.id in :ids group by recent.conversation.id
            )
            """)
    List<ChatMessage> latestFor(@Param("ids") List<Integer> ids);
}
