# kleppmann2017conflict

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Martin Kleppmann, Alastair R. Beresford. "A Conflict-Free Replicated JSON Datatype". *IEEE Transactions on Parallel and Distributed Systems*, vol. 28, no. 10, pp. 2733-2746, October 2017. (Metadata from Zotero item CLDC9QAP.)
- **DOI / URL:** 10.1109/TPDS.2017.2697382 / https://ieeexplore.ieee.org/document/7909007/
- **Stream:** S2
- **Peer-reviewed:** yes (journal article in IEEE TPDS; the PDF gives "Manuscript received 12 Aug. 2016; revised 15 Feb. 2017; accepted 4 Apr. 2017" on p. 1 and thanks "the anonymous reviewers" on p. 13)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page numbers below are PDF pages (1-14), not the journal pages (2733-2746). The proof of the convergence theorem is in an online appendix that is not in the PDF (p. 2, p. 13); it was not read.

## Claim

The paper defines an algorithm and formal semantics for a JSON-like datatype (arbitrarily nested maps and lists, with registers at the leaves) that can be modified concurrently on several devices. Replicas merge on the client, tolerate delayed, reordered and duplicated messages, converge to the same state, and "no updates are lost" (abstract). When two replicas concurrently assign different values to the same leaf, the datatype keeps both in a multi-value register and leaves the choice to the application or the user (p. 3, p. 1). The contribution is the semantics and a convergence theorem; the paper reports no implementation and no measurements (p. 13).

## Key passages

- p. 1: "The simplest way to resolve conflicts is to discard some modifications when a conflict occurs, for example using a “last writer wins” policy. However, this approach is undesirable as it incurs data loss." – the authors' argument against last-write-wins, which is our rejected option 1 in ADR 0005.
- p. 1: "Current applications solve this problem with a range of ad-hoc and application-specific mechanisms." – the problem statement; they want one general mechanism instead.
- p. 2: "No user input should be lost due to concurrent modifications." – the second of their three design principles (the first is convergence); it is the principle that Fig. 6 later shows has a cost.
- p. 2: "Our only requirement of the network is that messages sent by one replica are eventually delivered to all other replicas, by retrying if delivery fails. We assume the network may arbitrarily delay, reorder and duplicate messages." – their network model; it is the same kind of assumption as retries and duplicates in our sync.
- p. 2: "Without quorums, the strongest guarantee a system can give is causal ordering" – why they avoid total-order broadcast and any single ordering server (they want peer-to-peer collaboration without a central server, p. 2).
- p. 3: "We believe that conflict resolution is not a simple matter that can reasonably be left to application programmers." – the authors' position against hand-written merge functions (they cite Dynamo and CouchDB as examples, p. 3).
- p. 3: "Bayou has the advantage of being able to express global invariants such as uniqueness constraints, which require serialization and cannot be expressed using CRDTs" – the authors themselves state that a CRDT cannot express uniqueness constraints; the sentence continues that Bayou's "downside is that tentative transactions may be rolled back, requiring explicit handling by the application, whereas CRDTs are defined such that operations cannot fail after they have been performed on one replica".
- p. 3: "We use it only for primitive values for which no automatic merge function is defined." – the multi-value register records the conflict and does not resolve it; the text says a counter CRDT or a list could be used in its place.
- p. 5: "In this case it may be more desirable to discard one of the concurrent updates, and thus preserve the implicit schema that a to-do item has both a “title” and a “done” field." – Fig. 6: one replica deletes a to-do item while another marks it done; the merge resurrects an item without a title. A merge that loses nothing can break a rule the data is expected to obey.
- p. 13: "Concurrent operations are commutative, which ensures that replicas converge towards the same state without requiring application-specific conflict resolution logic." – the conclusion that convergence needs no domain rules; convergence is not the same as satisfying domain rules.
- p. 13: "if two replicas have processed the same set of operations, possibly in a different order, then they are in the same state" – the safety property of the theorem (liveness is asserted, not formalised, p. 13).
- p. 13: "A schema language could also support semantic annotations, such as indicating that a number should be treated as a counter rather than a register." – future work; a per-field annotation that tells the system how to merge.
- p. 13: "garbage collection (tombstone removal) is required in order to prevent unbounded growth of the data structure" – listed as missing; deleted list elements are only marked as deleted (p. 8).
- p. 13: "We are also working on a practical implementation of the algorithm, and will report on its performance characteristics in follow-on work." – no performance data in this paper.

Extraction note: the PDF text shows line-break hyphenation ("unde- sirable", "ap- plication"); quotes are given with the words rejoined, and the curly quotation marks of the paper are kept. Every quote was located with `--find` in phrase mode on the page given.

## Relevance to us

Stream S2, feeds [ADR 0005](../../decisions/0005-offline-sync-and-conflict-handling.md) (options 1 and 2) and gap G4. No link to the offline map ([ADR 0006](../../decisions/0006-offline-map.md)) or to geofencing: the paper does not discuss maps, location or games.

- **Option 1, last-write-wins on a snapshot:** the paper gives the standard argument for rejecting it, data loss (p. 1).
- **Option 2, a CRDT for the whole player state:** the paper supports what ADR 0005 says about it. Merge converges but does not protect a domain rule: Fig. 6 (p. 4-5) shows a merged state that violates an implicit schema, and the authors say (p. 3, citing the Bayou approach) that uniqueness constraints cannot be expressed with CRDTs. That is our "a mission is completed at most once" and "only one team wins an exclusive challenge". The cost named in ADR 0005 (the structure keeps history) matches the paper: elements are only marked as deleted (p. 8) and tombstone removal is future work (p. 13).
- **What we keep from the CRDT side:** the paper confirms that counters and sets, and registers, are established CRDTs (p. 2, p. 3). ADR 0005 reaches the same effect for visits (a grow-only set of facts) and team contributions (facts per player, total derived) without a CRDT library.
- **Position on who resolves conflicts:** the authors argue application programmers should not hand-write merges (p. 3); ADR 0005 takes a middle course, with fixed, shared and tested rules in `game-core` (not generic merge, not per-write code).

Inferred (not stated by the paper):

- The main reason the paper rejects a central ordering server (peer-to-peer collaboration, end-to-end encrypted messaging, p. 2) does not apply to us: we have one server by design, so the server can be the arbiter for the operations that need one.
- Lamport timestamps (p. 9: a counter and a replica id, giving a total order that respects causality and needs no synchronised clocks) could replace the "earliest client timestamp" tie rule for quiz answers across devices in ADR 0005, which says the client clock is not trusted for ordering. The paper does not discuss this use.
- Per-device sequence numbers in ADR 0005 play the role of the paper's rule that operations from one replica are applied in the same order everywhere (p. 9, causal dependencies).

## Limitations

Stated by the authors:

- Formal semantics only: performance is future work (p. 13).
- Missing features: move and undo operations, garbage collection (p. 13).
- Merged results "may be surprising to application programmers" (p. 13); a schema language may be needed (p. 5, p. 13).
- Only untyped JSON without an explicit schema is treated (p. 1).

Inferred (label: inferred):

- Inferred: no experiment of any kind, so nothing on conflict frequency, data size, battery or latency on phones, although the target is "mobile devices with poor network connectivity" (abstract).
- Inferred: the examples are shopping lists, to-do lists, text and colour maps (p. 3-5); there is no competing-users case (a shared score, an exclusive claim), and the only invariant discussion is one sentence about Bayou (p. 3).
- Inferred: for G4, the paper **confirms** the gap: generic merge by construction, without invariants, evaluated on nothing; it also gives the authors' own statement of the limit (uniqueness cannot be expressed). It does not weaken G4. For G5 it adds nothing: it has no evaluation to compare with perception-based or measured results.
- Inferred: the paper is background for a CRDT option we rejected, not a source for game progress; cite it for the limit of option 2 and for the data-loss argument against option 1.
