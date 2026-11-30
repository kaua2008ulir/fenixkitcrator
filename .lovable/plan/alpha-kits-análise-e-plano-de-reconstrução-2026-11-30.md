# Alpha Kits — análise e plano de reconstrução

## Objetivo e limites desta etapa

Reconstruir a aplicação a partir do HTML enviado, preservando suas funcionalidades e evoluindo a persistência, a segurança e a organização. **O editor será a experiência principal, não uma página institucional.**

Reconstrução e migração só começam após aprovação.

## 1. O que existe no HTML

Documento completo analisado: 515 linhas e aproximadamente 150 mil caracteres.

### Inventário funcional a preservar

- **Interface:** marca Alpha Kits, verde-lima, temas claro/escuro, catálogo à esquerda, uniforme central, propriedades à direita; menu inferior e painéis deslizantes no celular.
- **Modelos:** Kit completo incorporado; camisa, mangas, gola, punhos e short em frente/costas, com interior/sombra. Importar, nomear, ativar e remover outros SVGs.
- **Cores:** seis combinações prontas; cor/hexadecimal, RGB/HSL, favoritas/recentes, copiar entre peças e visibilidade opcional.
- **Elementos:** texto, nome, número, escudo vetorial, patrocinador com fundo e imagem. Selecionar, arrastar, escalar, girar, duplicar, excluir, bloquear, ordenar camadas e transferir de vista; fontes, tamanho, cores e contornos.
- **Visualização:** frente/costas, zoom, ajuste à tela, desfazer/refazer e atalhos.
- **Estampas:** liso, listras verticais/horizontais, diagonais, degradê, xadrez e pontos; biblioteca SVG/PNG/JPG; aplicação por peças/vista, recorte na silhueta, margens transparentes, arte única/repetição/molde, escala, posição, rotação, espelhamento, opacidade, centralização por peça e recoloração SVG.
- **Catálogo:** upload múltiplo de estampas, nome, modo/destino/vista, ativação/exclusão e guias normal/sobreposto. Fontes padrão/Google e TTF/OTF/WOFF/WOFF2 próprias, ativação/exclusão e incorporação na exportação.
- **Projetos e conta:** criar/nomear/salvar/abrir localmente, caminhos de sincronização; e-mail, Google, saída e recuperação de senha.
- **Exportação:** SVG frente/costas lado a lado; PNG **2280 × 1200**, fundo branco, com marca-d'água incorporada no original.
- **Orçamento:** resumo WhatsApp com projeto/modelo/cores/elementos/estampas; registro e reabertura do uniforme. Estados **Novo, Em contato, Aprovado, Em produção, Entregue**.
- **Backup e segurança:** catálogo exportável/restaurável, exclusão de pedidos, cofre com senha, cifragem de pedidos/backups, backup diário ao desbloquear e retenção dos 10 mais recentes.

**Catálogo:** o código suporta múltiplos modelos, mas só um está incorporado.

### Regras e limites encontrados

Imagens do cliente: **3 MB**; modelos SVG: **2 MB / 80 formas**; estampas SVG: **600 mil caracteres**; fontes: **500 KB**. Histórico: **80 estados**; cores SVG editáveis, favoritas e recentes: **12** cada. Elementos: escala até **6×**, rotação **−180° a 180°**, com limites próprios por tipo. Cofre: senha de **12 caracteres**, sem recuperação da chave no fluxo original. Esses limites serão reproduzidos e testados; mudanças exigem autorização.

## 2. Dependências, lacunas e base existente

- **Nuvem não configurada:** o HTML tem endereço/chave de conta vazios e WhatsApp de exemplo. Fluxos presentes no código não comprovam funcionamento real.
- **Ambiente original:** downloads, identificação do dono e uma alternativa de banco usam `window.claude`. Migrar para downloads do navegador e Lovable Cloud.
- **Integrações antigas:** adaptadores Firebase, banco genérico e tabela `kv` serão substituídos por entidades próprias, sem recriar uma tabela única para todos os conceitos.
- **Persistência:** projetos, catálogo, fontes e pedidos têm cópias locais e fallbacks silenciosos. Distinguir salvo no aparelho, salvo na conta e falha de sincronização.
- **Orçamento:** o WhatsApp envia texto, não anexa imagens automaticamente; falta formulário completo de contato. Guardar prévia privada e permitir baixar/compartilhar, sem prometer anexo automático.
- **Segurança de SVG:** remover scripts, eventos e referências perigosas, preservando geometria, cores e recortes válidos.
- **Cofre:** preservar cifragem e senha; não substituir silenciosamente por simples controle de acesso. Validar backups antigos com arquivo real, sem pedir senha pelo chat.
- **Eventos duplicados:** consolidar funções administrativas antigas/novas e ouvintes sobrepostos, evitando gravações e pedidos duplicados.

**No projeto Lovable:** já existem login, `designs`, `stamps`, `user_roles` e o editor dos cinco SVGs anteriores. Não apagar contas ou dados. Hoje a lista permite visualizar/excluir, mas não reabrir para editar; salvar insere novas linhas. Faltam histórico completo, elementos genéricos, SVG, catálogo de modelos/fontes, pedidos e cofre.

Preservar também os recursos específicos já pedidos no site: números costas/frente/short, escudo automático, múltiplos patrocínios nas cinco posições e seletor único de padrões/estampas. Converter projetos existentes com compatibilidade.

## 3. Plano por etapas

### Etapa 1 — Fundação e compatibilidade
- Documento de projeto versionado: modelo, cores por peça, elementos, estampas e arquivos.
- Importar geometria do Kit completo sem redesenhar nem perder punhos, sombras ou transformações.
- Conversores para projetos do HTML e do site atual, mantendo cópia original; inventário de equivalência e arquivos de teste.

**Aceite:** projeto convertido reproduz peças, cores, vistas e elementos sem sobrescrever o original.

### Etapa 2 — Editor completo e identidade Alpha Kits
- Três painéis, menu móvel, temas claro/escuro e verde-lima.
- Peças, paletas, favoritos, recentes e padrões em biblioteca unificada.
- Elementos com arraste, escala, rotação, camadas, bloqueio, duplicação, exclusão e transferência de vista.
- Histórico, atalhos, zoom e recursos atuais de números, escudos e patrocínios.

**Aceite:** alterações imediatas; arraste é uma única ação no histórico; bloqueados não se movem; mesma edição concluída no celular e computador.

### Etapa 3 — Catálogo e estampas avançadas
- Administração autenticada de modelos, peças, estampas e fontes.
- Três modos de estampa, recorte, vista, destino, espelhamento, opacidade e recoloração SVG.
- Upload múltiplo, guias normal/sobreposto, ativação e fontes próprias.
- Guardar versões usadas pelos projetos; desativar/remover do catálogo não quebra projetos antigos.

**Aceite:** cadastro aparece para outros clientes e encaixa nos três modos; cliente não altera catálogo nem chamando a operação diretamente.

### Etapa 4 — Projetos, contas e exportação
- Criar, nomear, salvar, atualizar e reabrir por ID próprio, sem sobrescrever nomes iguais.
- Rascunho local para visitantes; sincronização da conta com falhas/conflitos sinalizados.
- Google, e-mail, confirmação e recuperação de senha, preservando contas.
- SVG e PNG em alta resolução com frente/costas, fontes, imagens e estampas; conservar opção original de marca-d'água.

**Aceite:** salvar → sair → entrar → reabrir → editar → atualizar preserva tudo; downloads comuns correspondem à prévia.

### Etapa 5 — Orçamentos e pedidos
- Contato, projeto e prévia do momento do pedido; resumo para WhatsApp.
- Administração com filtros, detalhes, reabertura do uniforme e os cinco estados originais.
- Evitar duplicações e proteger pedidos/contatos contra leitura pública. Solicitar o WhatsApp comercial antes da integração final.

**Aceite:** orçamento real registrado, WhatsApp correto aberto e pedido consultado/atualizado na administração.

### Etapa 6 — Cofre, backups e migração
- Senha, cifragem de pedidos/backups, bloqueio e restauração.
- Backup diário **ao desbloquear** e retenção de 10; não apresentar como agendamento independente.
- Recuperação de catálogo, estampas, fontes, arquivos e pedidos; manter exportação de catálogo.
- Importação antiga validada, com prévia e confirmação antes de substituir dados.

**Aceite:** backup restaura uniforme completo; senha errada falha com segurança; dados privados não aparecem publicamente.

### Etapa 7 — Validação e publicação
- Testes de conversão, histórico, bloqueio, acesso e limites de arquivo.
- Fluxos reais de visitante, cliente e administrador: editar, salvar/reabrir, exportar, pedir orçamento, cadastrar catálogo e restaurar.
- Comparação com HTML, celular/tablet/computador, falhas de rede, desempenho e metadados próprios por página.

**Aceite:** equivalência sem funções removidas e fluxos reais verificados antes da publicação.

## 4. Arquitetura técnica proposta

- **React 19, TypeScript, TanStack Start/Router, Tailwind**, compatíveis com Lovable. Controles reutilizáveis; sem iframe nem injeção do HTML inteiro.
- Módulos: editor, catálogo, projetos, pedidos, administração, exportação e cofre. Ações tipadas com histórico; TanStack Query para dados remotos.
- Renderizador SVG único para prévia/exportação, IDs únicos de recortes/padrões e geometria normalizada sem deslocar artes do molde.
- Funções de servidor TanStack; processamento visual e cifragem no navegador. Remover dependências Claude/Firebase.
- Reutilizar `designs`, `stamps`, `user_roles`, adicionando só campos necessários. Entidades próprias para modelos, fontes, pedidos, configuração pública, cofre e backups.
- Arquivos no Lovable Cloud: catálogo publicável; imagens de clientes, pedidos e backups privados. Referências aos arquivos em vez de grandes imagens repetidas.
- Catálogo ativo público; projetos por proprietário; catálogo, pedidos e cofre administrados com papel validado no servidor e políticas de acesso. Rotas privadas protegidas, preservando endereços atuais.
- Pedidos de visitantes por operação validada e protegida contra abuso; contatos nunca públicos. Cifragem também acompanhada de controle de acesso.
- Migrações aditivas, permissões explícitas, índices e recuperação; administrador nunca derivado de campo editável pelo cliente.

## Validação solicitada

Aprovar a preservação integral e migração por etapas; começar pela fundação e pelo editor.
