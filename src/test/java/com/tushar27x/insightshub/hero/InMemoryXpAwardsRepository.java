package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.repository.XpAwardsRepository;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** {@link XpAwardsRepository} in memory, with V11's key: one award per (user, type). The SQL is checked in an IT. */
public class InMemoryXpAwardsRepository extends XpAwardsRepository {

    private final Set<String> paid = ConcurrentHashMap.newKeySet();
    public final java.util.Map<String, Integer> xp = new ConcurrentHashMap<>();

    public InMemoryXpAwardsRepository() {
        super(null, "v2");
    }

    @Override
    public boolean insert(long userId, String type, int xpPaid, Instant now) {
        boolean added = paid.add(userId + ":" + type);
        if (added) {
            xp.put(userId + ":" + type, xpPaid);
        }
        return added;
    }

    @Override
    public Set<String> findTypes(long userId) {
        Set<String> types = new HashSet<>();
        for (String key : paid) {
            if (key.startsWith(userId + ":")) {
                types.add(key.substring(key.indexOf(':') + 1));
            }
        }
        return types;
    }

    /** Takes a paid award back, to simulate the transaction rolling back. */
    public void forget(long userId, String type) {
        paid.remove(userId + ":" + type);
        xp.remove(userId + ":" + type);
    }
}
