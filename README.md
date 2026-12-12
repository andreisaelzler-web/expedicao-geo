# Expedição Geo — versão site (primeira versão)

Jogo RPG de aprendizagem de Geografia do professor Andrei: missões, minijogos,
mundos para viajar, loja, construir e ranking. Aluno entra com a matrícula;
professor entra separado, com e-mail e senha, e vê desempenho, lança foto da
atividade, notas e cartões QR.

Site estático simples (HTML/CSS/JS, sem framework), feito para hospedar
grátis na Vercel a partir do repositório GitHub `andreisaelzler-web/expedicao-geo`.

## Como testar no computador

Abra o arquivo `index.html` no navegador, ou rode um servidor local:

```bash
cd expedicao-geo-site
python3 -m http.server 8000
# abra http://localhost:8000
```

- **Aluno:** digite qualquer matrícula e a mesma matrícula como senha.
  Na primeira vez o personagem é criado (começa com 100 moedas).
- **Professor:** na aba Professor, o primeiro e-mail/senha digitados viram o
  acesso do professor **neste aparelho** (login local de teste).

## Como subir no GitHub e importar na Vercel

1. Suba todos os arquivos desta pasta para o repositório
   `andreisaelzler-web/expedicao-geo` (o `index.html` precisa ficar na raiz
   do repositório, junto com `style.css`, `app.js` e a pasta `assets/`).
   Pelo site do GitHub: **Add file → Upload files**, arraste os arquivos e
   confirme o commit. Ou, com Git instalado:

   ```bash
   git init
   git add .
   git commit -m "Primeira versão site do Expedição Geo"
   git branch -M main
   git remote add origin https://github.com/andreisaelzler-web/expedicao-geo.git
   git push -u origin main
   ```

2. Na Vercel: **Add New → Project → Import** o repositório `expedicao-geo`.
   Não precisa mudar nada: framework "Other", sem comando de build, diretório
   de saída é a raiz. Clique em **Deploy**.
3. A Vercel gera um link público (algo como `expedicao-geo.vercel.app`).
   É esse link que os alunos abrem no Chromebook e no celular, em tela cheia
   e landscape pelo botão ⛶ dentro do jogo.
4. Cada vez que subir uma alteração no GitHub, a Vercel republica sozinha.

## O que esta primeira versão faz

- Página inicial do aluno organizada e enxuta: mundo RPG com o personagem,
  perfil e XP bem pequenininhos no cantinho, ícones para Missões, Minijogos,
  Viajar, Loja, Construir e Ranking.
- Viajar/teletransportar entre Porto dos Navegadores, Brasil, Amazônia,
  Egito/Saara, Japão, Europa, Polo Norte, Everest e Oceania. A pergunta
  nasce do lugar onde o aluno está; o baú só abre com o desafio da rosa dos
  ventos daquele lugar.
- Missão #1 Tribunal das Imagens (verdadeiro/falso), Escape Room de objeto
  escondido com pergunta do cenário, loja com armaduras/espadas/equipamentos,
  construir mundinho de blocos e ranking.
- Área do professor separada e restrita: Desempenho, Lançar foto
  (cartão QR + caderno, nota de 0 a 8), Notas, Cartões QR e Turmas/planejamento.
- Tela cheia e landscape no celular e no computador.

## Limites desta versão (Supabase entra depois)

**Importante:** nesta primeira versão **nada é salvo num servidor**. Alunos,
XP, moedas, notas e o login do professor ficam guardados só no navegador do
aparelho onde foram criados (`localStorage`). Se trocar de aparelho ou limpar
o navegador, os dados somem, e o ranking mostra só quem jogou naquele aparelho.

Para salvar de verdade, o próximo passo é ligar o **Supabase** (grátis):

1. Criar conta e projeto no Supabase.
2. Ativar o login do professor por e-mail/senha (Supabase Auth).
3. Criar as tabelas de alunos (matrícula, turma, XP, moedas, itens),
   atividades, lançamentos de foto/nota e cartões QR.
4. Trocar o `localStorage` do `app.js` pelas chamadas ao Supabase, para o
   aluno jogar no Chromebook, em casa e no celular com o mesmo personagem,
   e o professor ver a turma inteira de qualquer aparelho.
5. Depois disso entram a leitura do QR pela câmera e a análise da foto da
   atividade por IA, lançando nota, relatório, painel e ranking sozinhos.

## Estrutura

```
index.html   página única (entrada, mundo do aluno, área do professor)
style.css    visual do jogo
app.js       lógica: entrada, mundos, desafios, loja, construir, professor
assets/      imagens do Andrei (personagens, cenários, itens), otimizadas
```
