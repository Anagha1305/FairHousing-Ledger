# Legal knowledge base

`legal_knowledge_base.json` is intentionally empty. Add an entry only after checking the official source and current applicability for the configured jurisdiction. The retriever ignores entries unless `verified` is `true`.

Expected entry shape:

```json
{
  "id": "law_001",
  "jurisdiction": "India - Maharashtra",
  "source_name": "Official publication title",
  "section": "Exact section reference",
  "legal_text": "Exact verified provision text",
  "source_url": "https://official-source.example/",
  "effective_date": "YYYY-MM-DD",
  "verified": true
}
```

Do not use synthetic sample entries as legal evidence. Keep illustrative data marked `verified: false`; it will be excluded from retrieval and citations.
