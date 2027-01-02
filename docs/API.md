# Documentação interna da API — FácilCred Imobiliários

Documento interno (não público). Descreve os contratos usados entre o Painel Admin
(`Facilcred-Painel-Imobiliario`) e o Marketplace público (`Facilcred-Imobiliarios2`).

## Campo `estado` (registos de imóveis)

O campo `data.estado` dos anúncios de imóveis (coleção `gestao`, `tipo='Imóveis'`)
aceita os seguintes valores:

| Valor | Significado | Visível no site público? |
|---|---|---|
| `Em análise` | Submetido, aguarda moderação | Não |
| `Disponível` | Aprovado/publicado | **Sim** |
| `Pausado` | Pausado pelo anunciante (Abel) ou pelo admin | Não |
| `Recusado` | Rejeitado na moderação | Não |
| `Suspenso` | Suspenso pelo admin | Não |
| `Reservado` | Reservado | Não |
| `Vendido` | Vendido | Não |
| `Alugado` | Arrendado | Não |

Notas:

- A API de dados **não valida** o valor de `estado` contra uma lista fechada: grava o
  valor enviado. A lista acima é a lista suportada (a mesma usada nos menus Situação
  e nos filtros do Painel Admin).
- `Pausado` foi adicionado em 2027-01-02 (Painel commit `74af6bf`): passou a constar
  do menu Situação do editor e do filtro da lista de Anúncios, e a API aceita-o.
- Na conta do anunciante (Marketplace), "Pausar anúncio" grava `estado='Pausado'` e
  "Reativar anúncio" grava `estado='Disponível'`.

## Feed público (`GET /api/public/imoveis`)

- Devolve apenas anúncios com `estado === 'Disponível'` (nunca `Pausado`).
- No Marketplace inclui também propostas aprovadas (estado `Disponível`/`Aceita`).
- Campos por item: `id`, `nome`, `tipo`, `modo`, `local`, `preco`, `descricao`,
  `foto`, `video`.

## Outros estados por tipo (Painel)

- Anunciantes: `Em análise`, `Ativo`, `Suspenso`
- Clientes: `Ativo`, `Inativo`
- Receitas: `Pendente`, `Recebido`, `Cancelado`, `Estornado`
- Planos: `Ativo`, `Inativo`
- Propostas: `Em análise`, `Aceita`, `Disponível`, `Recusada` (no Marketplace, propostas
  novas nascem com estado `pendente`, mostrado como "Em análise"/"Em revisão")
- Contatos: `Novo`, `Em atendimento`, `Concluído`
- Serviços: `pendente`, `aprovado`, `recusado`
- Visitas: `confirmed`, `cancelled`, `completed`, `pendente`
