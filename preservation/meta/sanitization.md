# Recibo de sanitização — PR #53

- Data: 2026-12-31 (UTC).
- Escopo: `preservation/exports/*.json` e tars de docs (`preservation/docs/*.tar` e duplicatas em `preservation/exports/*-docs.tar`).
- Antes: 10 e-mails, 10 contatos telefônicos/contactos e 4 nomes completos nos exports; 25 e-mails, 0 telefones de contato e 4 nomes completos nos tars de docs (contagens por regex de alta precisão).
- Depois: 0 e-mails, 0 telefones/contactos e 0 nomes completos nos exports; 0/0/0 nos tars.
- Placeholders usados: `<EMAIL_REDACTED>`, `<PHONE_REDACTED>`, `<AUTHOR_NAME_REDACTED>`, `<PERSON_NAME_REDACTED>`.
- Ficheiros alterados: 4 JSON de exports e 10 tars (5 docs + 5 duplicatas).
- Metadados preservados: IDs de PR/issue, títulos, estados, datas, URLs, logins GitHub, IDs/comentários e contagens foram comparados e permaneceram iguais; apenas texto de body/comentários e `author.name` foram sanitizados.
- Telefones: substituição só para padrões de contato com área code/+55/separadores; IDs/hashes/URLs sem esse padrão não foram alterados.
- Checagens: tars abertos e listados; sem `.env`, `.pem`, `.key`, `id_rsa`, `.npmrc`, `.netrc` ou credenciais; scan de alto confiança sem tokens/chaves/credenciais reais; readback com `sha256sum -c`.
- O backup sanitizado foi copiado para `backup/exports-sanitized/` e o manifesto do backup foi regenerado.