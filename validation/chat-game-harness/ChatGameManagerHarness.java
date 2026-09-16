import dev.kokoto.webchat.ChatGameManager;

/* KWC 파일 안내 / KWC file guide
 * 다중 이벤트, ID별 작업, 참가/추첨, identity 저장, 재시작 복구를 검증한다.
 * Verifies multiple events, ID-addressed actions, participation/draw, identity persistence, and restart recovery.
 */

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Properties;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

public final class ChatGameManagerHarness {
    private static int assertions;

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("kwc-chat-game-");
        ChatGameManager games = new ChatGameManager(root);
        check(games.snapshot("").game() == null, "new store is empty");
        check(!games.create("bad", "Event", 3, 1, "admin").ok(), "invalid type rejected");
        ChatGameManager.Result normalized = games.create("firstcome", "Normalized first come", 2, 3, "admin");
        check(normalized.ok() && Integer.valueOf(3).equals(normalized.game().get("maxParticipants")), "first-come capacity is normalized to winner count");
        check(Integer.valueOf(3).equals(normalized.game().get("winnerCount")), "first-come winner count is authoritative capacity");
        games.delete(String.valueOf(normalized.game().get("id")));

        ChatGameManager.Result createdA = games.create("firstcome", "Fast two", 20, 2, "admin");
        Thread.sleep(2L); // createdAt uses millisecond precision; keep the ordering assertion deterministic.
        ChatGameManager.Result createdB = games.create("lottery", "Lucky one", 4, 1, "admin", false);
        check(createdA.ok() && createdB.ok(), "two events can exist at once");
        String idA = String.valueOf(createdA.game().get("id"));
        String idB = String.valueOf(createdB.game().get("id"));
        check(!idA.equals(idB), "events have unique ids");
        check(games.list("").size() == 2, "event list exposes both events");
        check("Lucky one".equals(games.list("").get(0).get("title")), "newest event sorts first");
        check(Boolean.FALSE.equals(games.snapshot(idB, "").game().get("relayAnnouncements")), "per-event relay scope preserved");

        check(games.join(idA, "A", "alice_real", "Alice").ok(), "first event player joined");
        check("alice_real".equals(firstIdentityValue(games.snapshot(idA, "").game(), "participants", "username")), "participant real username is exposed separately from display name");
        ChatGameManager.Result duplicate = games.join(idA, "a", "alice_real", "Alice 2");
        check(duplicate.ok() && "already_joined".equals(duplicate.error()) && !duplicate.changed(), "join is idempotent per event");
        check(games.join(idB, "A", "alice_real", "Alice").ok(), "same player may join another event");
        ChatGameManager.Result fullA = games.join(idA, "B", "bob_real", "Bob");
        check(fullA.ok() && "completed".equals(fullA.game().get("status")), "first-come completes immediately when all winner slots fill");
        check(Integer.valueOf(2).equals(fullA.game().get("maxParticipants")), "separate first-come participant capacity is not retained");
        check(labels(fullA.game(), "winners").equals(Set.of("Alice", "Bob")), "first arrivals win");
        check(values(fullA.game(), "winners", "username").equals(Set.of("alice_real", "bob_real")), "winner rows keep real usernames for display/real-name toggle");
        ChatGameManager.Result lateA = games.join(idA, "C", "carol_real", "Carol");
        check(!lateA.ok() && "game_not_open".equals(lateA.error()), "late first-come joins are rejected after automatic completion");
        check("open".equals(games.snapshot(idB, "").game().get("status")), "other event remains independently open");

        games.join(idB, "D", "dana_real", "Dana");
        games.join(idB, "E", "evan_real", "Evan");
        games.join(idB, "F", "fran_real", "Fran");
        check("ready".equals(games.snapshot(idB, "").game().get("status")), "full lottery becomes ready");
        ChatGameManager.Result drawn = games.draw(idB);
        check(drawn.ok() && "completed".equals(drawn.game().get("status")), "selected lottery drawn");
        check(labels(drawn.game(), "winners").size() == 1, "exact winner count drawn");
        check(labels(drawn.game(), "participants").containsAll(labels(drawn.game(), "winners")), "winner is participant");

        ChatGameManager.Result early = games.create("lottery", "Early lottery", 10, 3, "§x§b§7§a§e§b§c§lAdmin");
        String idEarly = String.valueOf(early.game().get("id"));
        games.join(idEarly, "G", "gina_real", "**§x§b§7§a§e§b§c§lGina**");
        ChatGameManager.Result earlyFinished = games.finish(idEarly);
        check(earlyFinished.ok() && "completed".equals(earlyFinished.game().get("status")), "selected lottery can finish early");
        check(labels(earlyFinished.game(), "participants").contains("Gina"), "color tags removed from participant names");
        check(labels(earlyFinished.game(), "winners").equals(Set.of("Gina")), "early lottery draws available participants only");

        ChatGameManager restored = new ChatGameManager(root);
        check(restored.list("").size() == 3, "all events restored from disk");
        check("Fast two".equals(restored.snapshot(idA, "b").game().get("title")), "event A restored by id");
        check(Boolean.TRUE.equals(restored.snapshot(idA, "b").game().get("joined")), "viewer join state is event-specific after restart");
        check(Boolean.FALSE.equals(restored.snapshot(idB, "").game().get("relayAnnouncements")), "announcement scope restored from disk");
        check(values(restored.snapshot(idA, "").game(), "participants", "username").containsAll(Set.of("alice_real", "bob_real")), "participant usernames survive restart");
        check(!restored.snapshot("missing-id", "").ok(), "unknown event id is rejected");

        ChatGameManager.Result deleted = restored.delete(idA);
        check(deleted.ok() && deleted.changed(), "explicit event deletion succeeds");
        check(restored.list("").size() == 2, "deleted event disappears from retained list");
        check(!restored.snapshot(idA, "").ok(), "deleted event cannot be reopened");
        ChatGameManager afterDeleteRestart = new ChatGameManager(root);
        check(afterDeleteRestart.list("").size() == 2, "event deletion persists across restart");

        long files;
        try (var stream = Files.list(root.resolve("chat-games"))) { files = stream.filter(p -> p.getFileName().toString().endsWith(".properties")).count(); }
        check(files == 2, "deleted event properties file is removed while other history remains");

        // 5.3.2 participation-cancellation coverage is isolated from the retained-list assertions above.
        Path cancelRoot = Files.createTempDirectory("kwc-chat-game-cancel-");
        ChatGameManager cancelGames = new ChatGameManager(cancelRoot);
        ChatGameManager.Result cancellableFirst = cancelGames.create("firstcome", "Cancellable first", 99, 3, "admin");
        String cancellableFirstId = String.valueOf(cancellableFirst.game().get("id"));
        check(cancelGames.join(cancellableFirstId, "fc1", "first1", "First One").ok(), "first-come participant can join before capacity");
        ChatGameManager.Result firstCancel = cancelGames.cancelParticipation(cancellableFirstId, "fc1");
        check(firstCancel.ok() && firstCancel.changed() && Boolean.FALSE.equals(firstCancel.game().get("joined")), "open first-come participation can be cancelled");
        check(((List<?>)firstCancel.game().get("participants")).isEmpty() && ((List<?>)firstCancel.game().get("winners")).isEmpty(), "first-come cancellation removes participant and provisional winner identity");
        check(!cancelGames.cancelParticipation(cancellableFirstId, "fc1").ok() && "not_joined".equals(cancelGames.cancelParticipation(cancellableFirstId, "fc1").error()), "cancelling a missing participation is rejected");
        cancelGames.join(cancellableFirstId, "fc1", "first1", "First One");
        cancelGames.join(cancellableFirstId, "fc2", "first2", "First Two");
        ChatGameManager.Result firstCompleted = cancelGames.join(cancellableFirstId, "fc3", "first3", "First Three");
        check("completed".equals(firstCompleted.game().get("status")), "first-come still auto-completes when winner slots fill");
        check(!cancelGames.cancelParticipation(cancellableFirstId, "fc1").ok(), "completed first-come participation cannot be cancelled");

        ChatGameManager.Result cancellableLottery = cancelGames.create("lottery", "Cancellable lottery", 3, 1, "admin", false);
        String cancellableLotteryId = String.valueOf(cancellableLottery.game().get("id"));
        cancelGames.join(cancellableLotteryId, "lot1", "lottery1", "Lottery One");
        cancelGames.join(cancellableLotteryId, "lot2", "lottery2", "Lottery Two");
        ChatGameManager.Result lotteryReady = cancelGames.join(cancellableLotteryId, "lot3", "lottery3", "Lottery Three");
        check("ready".equals(lotteryReady.game().get("status")), "full lottery reaches reversible ready state before draw");
        ChatGameManager.Result lotteryCancel = cancelGames.cancelParticipation(cancellableLotteryId, "lot2");
        check(lotteryCancel.ok() && "open".equals(lotteryCancel.game().get("status")), "lottery cancellation from ready reopens registration");
        check(((List<?>)lotteryCancel.game().get("participants")).size() == 2 && Boolean.FALSE.equals(cancelGames.snapshot(cancellableLotteryId, "lot2").game().get("joined")), "lottery cancellation removes only the caller");
        check(cancelGames.join(cancellableLotteryId, "lot4", "lottery4", "Lottery Four").ok(), "vacated lottery slot can be filled again");
        check(cancelGames.draw(cancellableLotteryId).ok(), "lottery still draws normally after cancellation/refill");
        check(!cancelGames.cancelParticipation(cancellableLotteryId, "lot1").ok(), "drawn lottery participation cannot be cancelled");
        ChatGameManager cancelRestored = new ChatGameManager(cancelRoot);
        check(Boolean.FALSE.equals(cancelRestored.snapshot(cancellableLotteryId, "lot2").game().get("joined")), "cancelled lottery participation remains absent after restart");

        // 5.3.1 poll + recruitment coverage is isolated so the legacy event-count assertions above stay stable.
        Path specialRoot = Files.createTempDirectory("kwc-chat-game-531-");
        ChatGameManager special = new ChatGameManager(specialRoot);
        ChatGameManager.Result poll = special.createPoll("Where next?", "Nether|End|Overworld", "admin", true);
        check(poll.ok() && "poll".equals(poll.game().get("type")), "poll can be created");
        String pollId = String.valueOf(poll.game().get("id"));
        check(special.vote(pollId, "p1", "player1", "Player One", 2).ok(), "poll vote accepted");
        check(Integer.valueOf(2).equals(special.snapshot(pollId, "p1").game().get("pollSelectedOption")), "viewer sees own selected option");
        check(special.vote(pollId, "p1", "player1", "Player One", 3).changed(), "poll vote may change while open");
        check(Boolean.TRUE.equals(special.snapshot(pollId, "p1").game().get("pollAllowCancel")), "poll vote cancellation defaults on");
        ChatGameManager.Result pollCancelled = special.cancelVote(pollId, "p1");
        check(pollCancelled.ok() && pollCancelled.changed() && Integer.valueOf(0).equals(pollCancelled.game().get("voteCount")), "poll vote can be cancelled while open when enabled");
        check(((List<?>)pollCancelled.game().get("pollSelectedOptions")).isEmpty(), "cancelled voter has no selected options");
        check(!special.cancelVote(pollId, "p1").ok() && "not_voted".equals(special.cancelVote(pollId, "p1").error()), "cancelling a missing vote is rejected");
        check(special.vote(pollId, "p1", "player1", "Player One", 3).ok(), "cancelled voter may vote again while poll remains open");
        check(Integer.valueOf(1).equals(special.snapshot(pollId, "").game().get("voteCount")), "changing a vote does not duplicate voter count");
        check(!special.vote(pollId, "p2", "player2", "Player Two", 9).ok(), "invalid poll option rejected");
        check(special.finish(pollId).ok(), "poll can be finalized");
        check(!special.vote(pollId, "p2", "player2", "Player Two", 1).ok(), "finalized poll rejects new votes");

        ChatGameManager.Result multiPoll = special.createPoll("Available days", "Fri|Sat|Sun", "admin", true, 0, 0L, true, 2);
        check(multiPoll.ok() && Boolean.TRUE.equals(multiPoll.game().get("pollMultiSelect")) && Integer.valueOf(2).equals(multiPoll.game().get("pollMaxSelections")), "multi-select poll stores its selection policy");
        String multiPollId = String.valueOf(multiPoll.game().get("id"));
        ChatGameManager.Result multiVote = special.voteSelections(multiPollId, "mp1", "multi1", "Multi One", List.of(1, 2, 2));
        check(multiVote.ok() && ((List<?>)multiVote.game().get("pollSelectedOptions")).equals(List.of(1, 2)), "duplicate choices collapse to one selection in a multi-select vote");
        ChatGameManager.Result sameMultiVote = special.voteSelections(multiPollId, "mp1", "multi1", "Multi One", List.of(1, 2));
        check(sameMultiVote.ok() && "already_voted".equals(sameMultiVote.error()) && !sameMultiVote.changed(), "submitting the same multi-select set is idempotent");
        ChatGameManager.Result duplicateChoice = special.vote(multiPollId, "mp1", "multi1", "Multi One", 2);
        check(duplicateChoice.ok() && "already_voted".equals(duplicateChoice.error()) && !duplicateChoice.changed(), "adding an already selected choice does not double-count it");
        ChatGameManager.Result overLimit = special.vote(multiPollId, "mp1", "multi1", "Multi One", 3);
        check(!overLimit.ok() && "poll_selection_limit".equals(overLimit.error()), "multi-select maximum is enforced after de-duplication");
        check(Integer.valueOf(1).equals(special.snapshot(multiPollId, "").game().get("voteCount")), "multi-select response count remains unique-voter based");
        ChatGameManager.Result lockedPoll = special.createPoll("Locked vote", "A|B", "admin", false, 0, 0L, false, 1, false);
        check(lockedPoll.ok() && Boolean.FALSE.equals(lockedPoll.game().get("pollAllowCancel")), "poll cancellation policy can be disabled");
        String lockedPollId = String.valueOf(lockedPoll.game().get("id"));
        check(special.vote(lockedPollId, "lp1", "locked", "Locked", 1).ok(), "locked poll accepts votes");
        ChatGameManager.Result lockedCancel = special.cancelVote(lockedPollId, "lp1");
        check(!lockedCancel.ok() && "vote_cancel_unavailable".equals(lockedCancel.error()), "locked poll rejects vote cancellation");

        ChatGameManager.Result singleApplicationRecruitment = special.createRecruitment("Simple roles", "Role1|Role2|Role3", "admin", false);
        check(singleApplicationRecruitment.ok() && Integer.valueOf(3).equals(singleApplicationRecruitment.game().get("maxParticipants")), "recruitment roles without explicit capacity default to one slot each");
        check(Boolean.FALSE.equals(singleApplicationRecruitment.game().get("recruitmentAllowMultipleApplications")), "default recruitment blocks multiple simultaneous role applications");
        check("single".equals(singleApplicationRecruitment.game().get("recruitmentConfirmMode")), "one-application recruitment uses single confirmation");
        String singleApplicationId = String.valueOf(singleApplicationRecruitment.game().get("id"));
        check("accepted".equals(special.applyRecruitment(singleApplicationId, "sa1", "single", "Single", "Role1").error()), "first one-application role is accepted");
        ChatGameManager.Result changedRole = special.applyRecruitment(singleApplicationId, "sa1", "single", "Single", "Role2");
        check(changedRole.changed() && "accepted".equals(changedRole.error()), "applying another role changes the one active application when duplicates are blocked");
        Map<String,Object> changedRoleSnapshot = special.snapshot(singleApplicationId, "sa1").game();
        check(recruitmentApplications(changedRoleSnapshot).size() == 1, "one-application mode keeps exactly one role application");
        check("".equals(applicationState(changedRoleSnapshot, "Role1")) && "accepted".equals(applicationState(changedRoleSnapshot, "Role2")), "role change removes the previous role instead of retaining a duplicate application");
        ChatGameManager.Result sameRoleBlocked = special.applyRecruitment(singleApplicationId, "sa1", "single", "Single", "Role2");
        check(sameRoleBlocked.ok() && "already_applied".equals(sameRoleBlocked.error()) && !sameRoleBlocked.changed(), "same-role reapplication stays idempotent when duplicates are blocked");

        ChatGameManager.Result recruitment = special.createRecruitment("Raid party", "Tank:1|Healer:1|DPS:2", "admin", false, false, 0L, true, "single");
        check(recruitment.ok() && Integer.valueOf(4).equals(recruitment.game().get("maxParticipants")), "recruitment capacity is sum of role slots");
        check(Boolean.TRUE.equals(recruitment.game().get("recruitmentAllowMultipleApplications")), "multiple role applications can be enabled independently from confirmation mode");
        String recruitmentId = String.valueOf(recruitment.game().get("id"));
        ChatGameManager.Result tankA = special.applyRecruitment(recruitmentId, "r1", "tank1", "Tank One", "Tank");
        check(tankA.ok() && "accepted".equals(tankA.error()), "first role applicant is accepted");
        ChatGameManager.Result tankB = special.applyRecruitment(recruitmentId, "r2", "tank2", "Tank Two", "tank");
        check(tankB.ok() && "waiting".equals(tankB.error()), "overflow applicant enters role wait queue");
        check(Integer.valueOf(1).equals(tankB.game().get("recruitmentQueuePosition")), "wait queue position is exposed to applicant");
        check(special.applyRecruitment(recruitmentId, "r3", "healer", "Healer", "Healer").ok(), "independent role capacity accepts applicant");
        check(special.withdrawRecruitment(recruitmentId, "r1").ok(), "accepted applicant can withdraw");
        Map<String,Object> promoted = special.snapshot(recruitmentId, "r2").game();
        check("accepted".equals(promoted.get("recruitmentState")), "oldest waiter is automatically promoted into released role slot");
        check(Integer.valueOf(0).equals(promoted.get("recruitmentQueuePosition")), "promoted applicant leaves wait queue");
        ChatGameManager.Result secondRole = special.applyRecruitment(recruitmentId, "r2", "tank2", "Tank Two", "DPS");
        check(secondRole.changed() && "waiting".equals(secondRole.error()), "single-confirm recruitment allows a second role application but keeps it waiting while one role is confirmed");
        Map<String,Object> duplicated = special.snapshot(recruitmentId, "r2").game();
        check("single".equals(duplicated.get("recruitmentConfirmMode")), "default recruitment confirmation policy is single");
        check(recruitmentApplications(duplicated).size() == 2, "viewer snapshot exposes both role applications");
        check("accepted".equals(applicationState(duplicated, "Tank")), "original role remains confirmed in single-confirm mode");
        check("waiting".equals(applicationState(duplicated, "DPS")), "second role waits while another role is confirmed in single-confirm mode");
        ChatGameManager.Result sameDps = special.applyRecruitment(recruitmentId, "r2", "tank2", "Tank Two", "DPS");
        check(sameDps.ok() && "already_waiting".equals(sameDps.error()) && !sameDps.changed(), "same-role duplicate application is idempotently rejected");
        ChatGameManager.Result sameTank = special.applyRecruitment(recruitmentId, "r2", "tank2", "Tank Two", "Tank");
        check(sameTank.ok() && "already_applied".equals(sameTank.error()) && !sameTank.changed(), "same confirmed role cannot be duplicated");
        check(!special.withdrawRecruitment(recruitmentId, "r2").ok(), "withdraw without a role is rejected when multiple applications exist");
        check(special.withdrawRecruitment(recruitmentId, "r2", "DPS").ok(), "one role application can be withdrawn without removing other applications");
        Map<String,Object> afterDpsWithdraw = special.snapshot(recruitmentId, "r2").game();
        check(recruitmentApplications(afterDpsWithdraw).size() == 1 && "accepted".equals(applicationState(afterDpsWithdraw, "Tank")), "role-specific withdrawal preserves the confirmed role");
        check(special.applyRecruitment(recruitmentId, "r2", "tank2", "Tank Two", "DPS").changed(), "withdrawn role can be applied for again");
        check(special.withdrawRecruitment(recruitmentId, "r2", "Tank").ok(), "confirmed role can be withdrawn by role name");
        Map<String,Object> promotedOwnRole = special.snapshot(recruitmentId, "r2").game();
        check("accepted".equals(applicationState(promotedOwnRole, "DPS")), "single-confirm rebalance confirms an eligible remaining application after confirmed role withdrawal");

        ChatGameManager.Result multiRecruitment = special.createRecruitment("Flexible party", "Tank:1|Healer:1|DPS:1", "admin", false, false, 0L, "multi");
        check(multiRecruitment.ok() && "multi".equals(multiRecruitment.game().get("recruitmentConfirmMode")), "multi-confirm recruitment can be created explicitly");
        String multiRecruitmentId = String.valueOf(multiRecruitment.game().get("id"));
        check("accepted".equals(special.applyRecruitment(multiRecruitmentId, "m1", "multi", "Multi", "Tank").error()), "first multi-confirm role is accepted");
        check("accepted".equals(special.applyRecruitment(multiRecruitmentId, "m1", "multi", "Multi", "Healer").error()), "same user may have a second role confirmed in multi-confirm mode");
        Map<String,Object> multiSnapshot = special.snapshot(multiRecruitmentId, "m1").game();
        check(recruitmentApplications(multiSnapshot).size() == 2, "multi-confirm viewer keeps both applications");
        check("accepted".equals(applicationState(multiSnapshot, "Tank")) && "accepted".equals(applicationState(multiSnapshot, "Healer")), "multi-confirm mode permits multiple simultaneous confirmations");
        ChatGameManager.Result multiSame = special.applyRecruitment(multiRecruitmentId, "m1", "multi", "Multi", "Tank");
        check(multiSame.ok() && "already_applied".equals(multiSame.error()) && !multiSame.changed(), "multi-confirm mode still forbids duplicate application to the same role");
        check("waiting".equals(special.applyRecruitment(multiRecruitmentId, "m2", "other", "Other", "Tank").error()), "role capacity still creates a wait queue in multi-confirm mode");
        check(special.withdrawRecruitment(multiRecruitmentId, "m1", "Tank").ok(), "multi-confirm role-specific withdrawal succeeds");
        check("accepted".equals(applicationState(special.snapshot(multiRecruitmentId, "m2").game(), "Tank")), "oldest role waiter is promoted after multi-confirm withdrawal");

        ChatGameManager specialRestored = new ChatGameManager(specialRoot);
        check(Integer.valueOf(3).equals(specialRestored.snapshot(pollId, "p1").game().get("pollSelectedOption")), "poll vote persists across restart");
        check(((List<?>)specialRestored.snapshot(multiPollId, "mp1").game().get("pollSelectedOptions")).equals(List.of(1, 2)), "multi-select vote set persists across restart");
        check(Boolean.FALSE.equals(specialRestored.snapshot(lockedPollId, "lp1").game().get("pollAllowCancel")), "disabled vote-cancel policy persists across restart");
        Map<String,Object> restoredSingle = specialRestored.snapshot(recruitmentId, "r2").game();
        check("single".equals(restoredSingle.get("recruitmentConfirmMode")) && "accepted".equals(applicationState(restoredSingle, "DPS")), "single-confirm applications and state persist across restart");
        Map<String,Object> restoredMulti = specialRestored.snapshot(multiRecruitmentId, "m1").game();
        check("multi".equals(restoredMulti.get("recruitmentConfirmMode")) && "accepted".equals(applicationState(restoredMulti, "Healer")), "multi-confirm policy and remaining applications persist across restart");

        // 5.3.1 compatibility: one recruitment role was stored directly under the user UUID.
        Path legacyRoot = Files.createTempDirectory("kwc-chat-game-legacy-recruitment-");
        Path legacyDir = legacyRoot.resolve("chat-games");
        Files.createDirectories(legacyDir);
        Properties legacy = new Properties();
        legacy.setProperty("id", "legacy-recruitment");
        legacy.setProperty("type", "recruitment");
        legacy.setProperty("title", enc("Legacy recruitment"));
        legacy.setProperty("maxParticipants", "2");
        legacy.setProperty("winnerCount", "0");
        legacy.setProperty("relayAnnouncements", "false");
        legacy.setProperty("status", "open");
        legacy.setProperty("createdBy", enc("admin"));
        legacy.setProperty("createdAt", String.valueOf(System.currentTimeMillis()));
        legacy.setProperty("participants", enc("legacy-user") + ":" + enc("Legacy User"));
        legacy.setProperty("participantUsernames", enc("legacy-user") + ":" + enc("legacy_name"));
        legacy.setProperty("recruitmentRoles", enc("Tank") + ":1;" + enc("DPS") + ":1");
        legacy.setProperty("participantRoles", enc("legacy-user") + ":" + enc("Tank"));
        legacy.setProperty("participantStates", enc("legacy-user") + ":" + enc("accepted"));
        try (var out = Files.newOutputStream(legacyDir.resolve("legacy-recruitment.properties"))) { legacy.store(out, "legacy 5.3.1 fixture"); }
        ChatGameManager legacyLoaded = new ChatGameManager(legacyRoot);
        Map<String,Object> legacySnapshot = legacyLoaded.snapshot("legacy-recruitment", "legacy-user").game();
        check(legacySnapshot != null && "single".equals(legacySnapshot.get("recruitmentConfirmMode")), "legacy recruitment defaults to single-confirm policy");
        check(recruitmentApplications(legacySnapshot).size() == 1, "legacy single-role application migrates into one role-qualified application");
        check("accepted".equals(applicationState(legacySnapshot, "Tank")), "legacy confirmed role remains confirmed after migration");
        check("legacy_name".equals(firstIdentityValue(legacySnapshot, "participants", "username")), "legacy application identity survives migration");

        System.out.println("CHAT_GAME_MANAGER_HARNESS_PASS assertions=" + assertions);
    }

    private static String enc(String value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(String.valueOf(value).getBytes(StandardCharsets.UTF_8));
    }

    private static List<?> recruitmentApplications(Map<String,Object> game) {
        Object raw = game.get("recruitmentApplications");
        return raw instanceof List<?> values ? values : List.of();
    }

    private static String applicationState(Map<String,Object> game, String role) {
        for (Object value : recruitmentApplications(game)) {
            if (!(value instanceof Map<?,?> app)) continue;
            if (String.valueOf(app.get("role")).equalsIgnoreCase(role)) return String.valueOf(app.get("state"));
        }
        return "";
    }

    private static String firstIdentityValue(Map<String,Object> game, String key, String field) {
        Object raw = game.get(key);
        if (raw instanceof List<?> values) for (Object value : values) {
            if (value instanceof Map<?,?> item) return String.valueOf(item.get(field));
        }
        return "";
    }

    private static Set<String> values(Map<String,Object> game, String key, String field) {
        Set<String> out = new HashSet<>();
        Object raw = game.get(key);
        if (raw instanceof List<?> values) for (Object value : values) {
            if (value instanceof Map<?,?> item) {
                String valueText = String.valueOf(item.get(field));
                if (!valueText.isBlank() && !"null".equals(valueText)) out.add(valueText);
            }
        }
        return out;
    }

    private static Set<String> labels(Map<String,Object> game, String key) {
        Set<String> out = new HashSet<>();
        Object raw = game.get(key);
        if (raw instanceof List<?> values) for (Object value : values) {
            if (value instanceof Map<?,?> item) out.add(String.valueOf(item.get("label")));
        }
        return out;
    }

    private static void check(boolean value, String message) {
        assertions++;
        if (!value) throw new AssertionError(message);
    }
}
