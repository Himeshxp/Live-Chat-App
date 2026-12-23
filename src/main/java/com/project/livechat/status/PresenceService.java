package com.project.livechat.status;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PresenceService {
    private final ConcurrentHashMap<String, Set<String>> sessionsByEmail = new ConcurrentHashMap<>();
    private final Cache<String, Instant> lastSeenByEmail = Caffeine.newBuilder()
            .maximumSize(10_000)
            .build();


    // wasOffline method checks if user was offline
    // so that it can create a new sessiosn and mark as Online
    public synchronized boolean markOnline(String email , String sessionid) {
        Set<String> sessions = sessionsByEmail.computeIfAbsent(email, key -> ConcurrentHashMap.newKeySet());

        boolean wasOffline= sessions.isEmpty();
        sessions.add(sessionid);

        return wasOffline;
    }

    public synchronized boolean markOffline(String email , String sessionid) {
        Set<String> sessions = sessionsByEmail.get(email);
        if (sessions == null || !sessions.remove(sessionid)) {
            return false;
        }
        if (sessions.isEmpty()) {
            sessionsByEmail.remove(email);
            lastSeenByEmail.put(email, Instant.now());
            return true;
        }

        return false;
    }
    public boolean isOnline(String email) {
        Set<String> sessions = sessionsByEmail.get(email);
        return sessions != null && !sessions.isEmpty();
    }
    public Instant getLastSeen(String email) {
        return lastSeenByEmail.getIfPresent(email);
    }

}
