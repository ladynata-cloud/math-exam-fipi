# Candidate activation of 65 printed OGE short addresses

Status: proposed implementation; owner contract acceptance and requested Fable independent review required before merge. ADR 0017 describes the scope and historical guarantees. The owner's repeated request to complete all 75 entries is the product scope; this draft does not assert separate acceptance of the changed immutable-alias contract or Fable approval.

- Actual candidate b/oge26-2/NN/index.html files reuse the exact reviewed Git blobs of 65 preview pages from anchor d4266fceadedcf8d41c964f7bcaf3be053ff73b6. 10 direct source addresses unchanged.
- Exact original redirect blobs are preserved in docs/book-archive/oge26-2-original. Frozen v1/v2 (and six unused v2 aliases) remain byte-identical. The activation marker names the exact allowlist.
- New live gate authenticates candidate and base, rejects wrong/partial/extra changes, then executes the original historical verifier and the base verifier on reconstructed historical bytes. Existing historical fixture tests remain in CI; actual route tests now start from printed addresses, not previews. Actual HTTP plan compares approved new bytes for live aliases, old manifest for frozen files. Old query/hash contract opens the archive.
- Rollback is a reviewed release restoring all original alias blobs and historical test mode, without touching any storage. Do not perform partial rollback.
- Fable First: independent review requested, not completed. Private ff runner unavailable from this session. Do not publish activation on green CI alone until the contract and requested review are resolved.
