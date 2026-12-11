# Gestão de Pessoas

Aplicação web e desktop autónoma (HTML5 + CSS3 + JavaScript vanilla, sem build) para gestão de presenças, ausências, aprovações e análises de equipa.

## Funcionalidades Principais

- **Sectores:** `1-D`, `2-A`, `2-C`, `UCIMI`, `Coordenação`
- **Categorias:** `Especialista`, `Interno Formação Específica`, `Interno Formação Geral`, `Outro`
- **Razões de Ausência:** `Férias`, `Folgas`, `Baixa/Atestado`, `Descanso compensatório`, `Estágio`, `Licença`, `Outro`
- **5 Vistas de Calendário:**
  1. **Anual:** Mapa de calor 12 meses + Linha temporal (Gantt por pessoa)
  2. **Mensal:** Grelha Seg–Dom com feriados de Portugal e indicadores de cobertura
  3. **Semanal:** Matriz Pessoas × Dias (agrupável por Sector ou Categoria) com resumo diário de presentes por categoria
  4. **Diário:** Presentes vs Ausentes agrupados por Categoria (incluindo meios-dias Manhã/Tarde) e matriz Sector × Categoria
  5. **Lista:** Tabela pesquisável, ordenável, com exportação CSV/Excel e impressão PDF
- **Análises:** Por Período, Por Sector, Por Categoria e Por Pessoa (com Plafond Anual de Férias)
- **Feriados Nacionais de Portugal** calculados automaticamente (incluindo Sexta-Feira Santa, Páscoa e Corpo de Deus) + feriado municipal de Lisboa (13 de Junho) + feriados locais configuráveis
- **Alertas de Cobertura Mínima** configuráveis por Sector e Categoria
- **Acessos Diferenciados (4 Perfis):** `Coordenador`, `Gestor de Sector`, `Membro`, `Consulta`

---

## Como Usar Imediatamente (Modo Local)

1. Abra o ficheiro `index.html` diretamente no navegador (Chrome, Edge ou Firefox), instale como PWA ou utilize a aplicação desktop Windows.
2. A aplicação inicia limpa (sem dados de demonstração). Adicione os membros na aba **Equipa** ou importe em lote usando o modelo oficial `templates/modelo_equipa_gestao_pessoas.xlsx`.
3. Todas as alterações locais são guardadas automaticamente no dispositivo e pode fazer backup em JSON no separador **Definições & Cloud**.

---

## Como Partilhar com a Equipa na Cloud (Supabase Gratuito)

Para que cada pessoa aceda por link com o seu próprio login e permissões reais protegidas na base de dados:

1. Crie uma conta gratuita em [supabase.com](https://supabase.com) e crie um novo projeto.
2. No menu **SQL Editor** do Supabase, cole e execute o conteúdo completo de `supabase/schema.sql`.
3. Em **Project Settings → API**, copie o **Project URL** e a **anon public key**.
4. Tem duas opções para ligar a aplicação:
   - **Opção A (por utilizador na interface):** Abra a app, vá a **Definições & Cloud**, cole o URL e a Key, clique em **Guardar Configuração Supabase**, crie a primeira conta com o seu email (será promovida automaticamente a **Coordenador**) e clique em **Enviar Dados Locais para Cloud** se quiser migrar dados guardados localmente.
   - **Opção B (já pré-configurada no link partilhado):** Antes de publicar a pasta, preencha `DEFAULT_SUPABASE.url` e `DEFAULT_SUPABASE.anonKey` em `js/config.js`.
5. **Publicar o link gratuito:** Arraste a pasta do projeto para o [Netlify Drop](https://app.netlify.com/drop) ou publique via **GitHub Pages** / **Vercel**. Partilhe o URL com a equipa; cada membro cria a conta usando o email registado pelo Coordenador na aba **Equipa**.
