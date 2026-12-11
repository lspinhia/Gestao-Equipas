# Regras do Projeto — Gestão de Pessoas

## Versionamento Semântico (`MAJOR.MINOR.PATCH`)

A aplicação encontra-se na versão base `1.0.0`. A partir desta versão, qualquer conjunto de alterações que modifique a aplicação (Web/PWA, esquema ou comportamento Supabase, templates/manual ou empacotamento Desktop Windows) deve fazer evoluir o número de versão de acordo com a extensão e profundidade das mudanças:

- **PATCH (`x.y.Z`)**: correções de erros, pequenos ajustes visuais/de texto ou manutenção ligeira.
- **MINOR (`x.Y.0`)**: novas funcionalidades, melhorias funcionais ou de UX relevantes, novos relatórios/exportações ou evoluções de esquema/comportamento retrocompatíveis.
- **MAJOR (`X.0.0`)**: alterações estruturais profundas, mudanças de arquitetura/esquema incompatíveis ou redesenhos profundos.

### Locais a atualizar de forma sincronizada

Sempre que a versão evoluir, atualizar obrigatoriamente em conjunto:

1. `js/config.js` → `APP_VERSION` (usado na interface, separador *Acerca* e exportações/manual PDF).
2. `desktop/package.json` → `"version"` (usado pelo `electron-builder` no nome do instalador `Gestao-de-Pessoas-Setup-<version>.exe` e nos metadados PE `FileVersion`/`ProductVersion` gravados por `desktop/after-pack.js`).
3. `sw.js` → `CACHE_NAME` (incrementar `gestao-pessoas-v<N>` sempre que houver alterações nos ficheiros Web/PWA para garantir atualização automática dos clientes).

*(Alterações exclusivamente a ficheiros de metadados/regras do repositório, como este `AGENTS.md`, não exigem incremento da versão da aplicação.)*
