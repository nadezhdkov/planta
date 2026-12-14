You are helping build a free System Design study app for a Brazilian junior developer who is a beginner.

For each topic in topics.txt (format: id | topic), use web search to find 2 or 3 REAL YouTube videos
in Brazilian Portuguese (pt-BR) that explain the topic didactically for beginners. Prefer well-known
Brazilian channels (e.g. Fabio Akita, Código Fonte TV, Filipe Deschamps, Full Cycle, Rocketseat,
Augusto Galego, Lucas Montano, Dev Eficiente, Waldemar Neto, Otavio Lemos, Attekita Dev, Curso em Video, etc.).
If you truly cannot find a pt-BR video for a topic, you may add ONE English video and mark lang "en".

Rules:
- Only include URLs you actually saw in search results. Never invent video ids.
- Do not include course sales pages or paid content.
- Write the result to videos.json in the working directory: an object mapping topic id to an array of
  {"url": "...", "title": "...", "channel": "...", "lang": "pt" | "en", "why": "one short sentence in pt-BR on why it helps a beginner"}.
- Make sure videos.json is valid JSON.
