const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_123";
const BOB_UID = "bob_456";
const EVE_UID = "eve_789";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  if (testEnv) await testEnv.clearFirestore();
});

test("Unauthenticated requests to users and challenges are denied", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(unauthDb.collection("challenges").doc("IQ7K4M").get());
  await assertFails(unauthDb.collection("challenges").get());
});

test("User profile & PII private isolation enforce ownership and reject ghost fields", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const now = new Date(Date.now() - 1500);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set({
      userId: ALICE_UID,
      nickname: "Aarav",
      country: "India",
      occupationRole: "college",
      languageCode: "en",
      dailyGoalMinutes: 10,
      inferredAgeTrack: "ADULT",
      totalSparks: 12,
      currentStreak: 2,
      challengeWins: 1,
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("private").doc("account").set({
      userId: ALICE_UID,
      email: "aarav@example.com",
      inferredBirthYearHint: 2002,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Cross-user read & write denied
  await assertFails(bobDb.collection("users").doc(ALICE_UID).get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("private").doc("account").get());

  // Shadow update with ghost field rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      isAdmin: true,
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Future timestamp rejected
  await assertFails(
    aliceDb.collection("users").doc(BOB_UID).set({
      userId: BOB_UID,
      nickname: "Bob",
      country: "India",
      occupationRole: "job",
      languageCode: "en",
      dailyGoalMinutes: 15,
      inferredAgeTrack: "ADULT",
      totalSparks: 0,
      currentStreak: 0,
      challengeWins: 0,
      createdAt: new Date(Date.now() + 60000),
      updatedAt: new Date(Date.now() + 60000),
    })
  );
});

test("Share-Code Challenge Arena lifecycle: create, join, race submit, winner terminal lock & filtered queries", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const eveDb = testEnv.authenticatedContext(EVE_UID).firestore();
  const created = new Date(Date.now() - 5000);

  // Alice creates Share-Code room IQ7K4M
  await assertSucceeds(
    aliceDb.collection("challenges").doc("IQ7K4M").set({
      hostUid: ALICE_UID,
      hostName: "Alice",
      title: "Mixed Brain Duel",
      mode: "MIXED",
      worldId: "ALL",
      questionCount: 5,
      timeLimitSeconds: 90,
      seed: 987654,
      status: "WAITING",
      participantUids: [ALICE_UID],
      hostFinished: false,
      hostScore: 0,
      hostCorrect: 0,
      hostElapsedMs: 0,
      guestFinished: false,
      guestScore: 0,
      guestCorrect: 0,
      guestElapsedMs: 0,
      createdAt: created,
      updatedAt: created,
    })
  );

  // Unfiltered list query must fail; participant-filtered query succeeds
  await assertFails(aliceDb.collection("challenges").get());
  await assertSucceeds(aliceDb.collection("challenges").where("participantUids", "array-contains", ALICE_UID).get());

  // Bob looks up room by secret Share Code and joins
  await assertSucceeds(bobDb.collection("challenges").doc("IQ7K4M").get());
  await assertSucceeds(
    bobDb.collection("challenges").doc("IQ7K4M").update({
      guestUid: BOB_UID,
      guestName: "Bob",
      participantUids: [ALICE_UID, BOB_UID],
      status: "ACTIVE",
      updatedAt: new Date(Date.now() - 3000),
    })
  );

  // Eve cannot join an already ACTIVE room or hijack hostUid
  await assertFails(
    eveDb.collection("challenges").doc("IQ7K4M").update({
      guestUid: EVE_UID,
      guestName: "Eve",
      participantUids: [ALICE_UID, BOB_UID, EVE_UID],
      status: "ACTIVE",
      updatedAt: new Date(Date.now() - 2500),
    })
  );

  // Alice finishes first (5/5 in 24s)
  await assertSucceeds(
    aliceDb.collection("challenges").doc("IQ7K4M").update({
      hostScore: 4650,
      hostCorrect: 5,
      hostElapsedMs: 24000,
      hostFinished: true,
      updatedAt: new Date(Date.now() - 2000),
    })
  );

  // Bob finishes second (5/5 in 31s) -> Alice wins cleanly and status locks FINISHED
  await assertSucceeds(
    bobDb.collection("challenges").doc("IQ7K4M").update({
      guestScore: 4300,
      guestCorrect: 5,
      guestElapsedMs: 31000,
      guestFinished: true,
      status: "FINISHED",
      winnerUid: ALICE_UID,
      winnerName: "Alice",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Terminal state lock prevents post-finish tampering
  await assertFails(
    bobDb.collection("challenges").doc("IQ7K4M").update({
      guestScore: 9999,
      winnerUid: BOB_UID,
      updatedAt: new Date(Date.now() - 500),
    })
  );
});
