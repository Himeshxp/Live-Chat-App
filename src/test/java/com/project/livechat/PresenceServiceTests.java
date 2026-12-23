package com.project.livechat;

import com.project.livechat.status.PresenceService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PresenceServiceTests {
    @Test
    void onlyLastSessionDisconnectUpdatesLastSeen() {
        var presence = new PresenceService();
        String email = "user@example.org";
        assertTrue(presence.markOnline(email, "one"));
        assertFalse(presence.markOnline(email, "two"));
        assertFalse(presence.markOffline(email, "one"));
        assertTrue(presence.isOnline(email));
        assertNull(presence.getLastSeen(email));
        assertTrue(presence.markOffline(email, "two"));
        assertFalse(presence.isOnline(email));
        var lastSeen = presence.getLastSeen(email);
        assertNotNull(lastSeen);
        assertFalse(presence.markOffline(email, "two"));
        assertEquals(lastSeen, presence.getLastSeen(email));
    }
}
