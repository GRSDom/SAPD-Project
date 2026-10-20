# kohler2025consistent

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Mirko Köhler, George Zakhour, Pascal Weisenburger, Guido Salvaneschi. "Consistent Local-First Software: Enforcing Safety and Invariants for Local-First Applications". *IEEE Transactions on Software Engineering*, vol. 51, no. 1, pp. 53-65, January 2025.
- **DOI / URL:** 10.1109/TSE.2024.3477723 / https://ieeexplore.ieee.org/document/10713276/
- **Stream:** S2
- **Peer-reviewed:** yes (journal article in IEEE Transactions on Software Engineering, per Zotero metadata)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

## Claim

Eventually consistent replicated data types (CRDTs) converge, but a local check of an application invariant (for example "the balance is not negative") is not enough once replicas merge. The paper presents ConLoc, a system for Java that takes invariants and pre/postconditions written as annotations, verifies them with the Z3 solver, and decides for each method whether it can run locally and merge later (Weak) or needs coordination across replicas (Strong). The authors report that the verification is fast on their case studies and that the mixed Weak/Strong execution has lower latency and higher throughput than an all-Strong baseline that also keeps the invariants (p. 10).

Mechanism in short (pp. 6-7): a method is Weak if executing it keeps two states mergeable (property m2); otherwise it must be Strong, which means the states of all processes are merged before the method runs (property m3, rule TR-STRONG). Methods are not checked one by one against a hand-written rule: the solver derives the Weak/Strong labelling and rejects the program if a method fits neither case (p. 8).

## Key passages

- p. 2: "An implementation with only Weak operations cannot consistently ensure a non-negative balance, as concurrent withdrawals may result in a negative balance when merged everywhere." – the exact problem for a score or budget that must never go negative: two offline clients can each pass the local check and the merge breaks the invariant (worked example with a CRDT counter on p. 3).
- p. 2: "Sadly, Strong consistency sacrifices several advantages of local-first software such as offline availability." – the cost side: any operation that needs Strong consistency cannot be done while offline.
- p. 4: "In the example, withdraw executes with Strong consistency while the other methods execute with Weak consistency, enhancing availability." – in the running example only the operation that can break the invariant (withdraw) needs coordination; deposit and read stay local. The paper also shows (p. 3) that a method which cannot break the invariant alone (reset to 0) can still break it when concurrent with withdraw, so the label cannot be chosen by looking at one operation in isolation.
- p. 7: "TR-STRONG depends on and modifies the state of all processes." – a Strong method is executed atomically across all replicas, so it needs the other replicas reachable. A footnote on the same page says the rule can be adapted to require only a majority quorum.
- p. 10: "the latency of Account in MIXED is a third of that of ALL-STRONG" – the benefit of mixing: measured on the credit-account case study (four processes on AWS machines in the same cluster); the paper states that MIXED improves latency and throughput for all case studies compared to ALL-STRONG.
- p. 12: "Another limitation is that pre- and post-constraints are not checked against the source code." – the invariants and specifications are written by hand, and nothing verifies that the Java code matches them.

## Relevance to us

Stream S2 (offline-first synchronisation and conflict handling). The project brief leaves open "Which data can conflict during sync, and the resolution policy for each", and ADR 0001 defers "sync protocol and conflict resolution" to a later ADR; ADR 0002 places the outbox of pending events and conflict resolution in `packages/game-core`. This paper supports the following framing for that ADR:

- Our game has invariants that behave like the paper's account examples: a score or budget never negative, a limit not exceeded. The paper's Tournament case study lists "players maintain a positive budget" among its invariants (p. 9), and its Message Groups case study treats adding users as Strong because the upper bound can be violated after merging (p. 9).
- The Weak/Strong split is a useful vocabulary for classifying each game operation: which can be applied offline and merged later, and which needs the server as arbiter.

Inferred (not stated by the paper):

- ConLoc itself (Java compiler extension, Akka, ZooKeeper Atomic Broadcast, p. 8) does not fit our TypeScript stack (ADR 0001), so it would be a source of method, not a dependency.
- With a central server, a Strong operation could become a request the server accepts or rejects after the player is back online. The paper does not treat this client-server case with intermittently connected clients.
- A rule such as "a mission is completed at most once" is a uniqueness or bound invariant like the paper's Distributed Lock (only one replica owns the lock) and Message Groups examples (p. 9), but the paper does not discuss missions or game rewards.

## Limitations

Stated by the authors:

- Annotations are limited to first-order logic, and recursive data types need manual help (p. 12).
- Simplifying assumptions: numeric values do not overflow and programs do not run out of memory (p. 12).
- Specifications are not checked against the Java source (p. 12).
- The model assumes a fixed number of processes (p. 6); for the Riak library the authors set the number of replicas to a fixed value to work around Z3's lack of partial maps (p. 9).
- Annotating the five Riak CRDT types took about four working days (p. 9).
- The approach targets state-based replication and Java (p. 2).

Inferred (label: inferred):

- The performance evaluation runs four processes in the same cloud cluster (p. 10); it does not test mobile clients, long offline periods or network partitions, which are our main scenario.
- Strong operations need all (or a quorum of) replicas reachable (p. 7), so under long disconnections they are unavailable; the paper quantifies throughput and latency, not availability during partitions.
- The paper gives no guidance on how to design user-facing behaviour when a Strong operation is refused.

Not relied on: the translation equations (Fig. 5), Table I and the numeric values in Fig. 8-9. Page 7 (rules TR-WEAK, TR-STRONG, TR-MERGE) was checked as an image.
