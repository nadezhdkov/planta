Write 3 guided System Design interview exercises in Brazilian Portuguese for a beginner (junior) developer,
in the exact YAML format of content/entrevistas/01-encurtador-url.yaml and 02-xadrez-online.yaml
(read both first). Simple words, correct numbers, original text. Each has 6 steps with the same ids
(requisitos, estimativa, api, dados, desenho, tradeoffs); each step has titulo, pergunta, dicas (1-2, optional), referencia.
Use markdown inside referencia. `videos` must be an id from content/videos.json; `pratica` (optional) a folder name in content/cenarios.
Double-check the arithmetic in every estimate (write clean, step-by-step math).

Files:
- content/entrevistas/03-chat.yaml          (nivel: pleno; WhatsApp-like 1:1 chat with delivery/read status; videos tempo-real)
- content/entrevistas/04-fotos.yaml         (nivel: pleno; Instagram-like photo upload + followers feed; videos blob-e-cdn; pratica cdn-imagens)
- content/entrevistas/05-motoristas-proximos.yaml (nivel: senior; the part of Uber that finds nearby drivers: location updates, geohash/grid, matching; videos sharding)
Validate the YAML parses (python3 -c "import yaml" may not exist; then check carefully by eye: quote strings with ': ').
