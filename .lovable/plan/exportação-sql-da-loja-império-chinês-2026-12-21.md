# Exportação SQL da loja Império Chinês

## Dados confirmados
- Loja encontrada: `imperio-chines` (`64e816d8-7baf-4bea-8f6f-3eb6ba5ad600`).
- Registros a exportar: 1 loja, 4 categorias, 13 produtos e 4 zonas de entrega.

## Entrega
- Criar o arquivo `imperio-chines.sql` nos Arquivos do usuário.
- Incluir somente comandos `INSERT` para `tenants`, `categories`, `products` e `delivery_zones`, nessa ordem para respeitar os relacionamentos.
- Manter todos os IDs, inclusive `owner_id` e `tenant_id`, todos os valores e os nomes atuais das colunas.
- Usar listas explícitas de colunas e preservar valores nulos, booleanos, numéricos, textos e datas sem alterar seu conteúdo.
- Não incluir exclusões, atualizações, alterações de estrutura nem comandos de conflito.
- Anexar o arquivo SQL na resposta final.

## Detalhes técnicos
- Consultar os registros reais pelo `tenant_id` confirmado, sem alterar o banco.
- Gerar literais SQL com escape correto de aspas e caracteres especiais.
- Conferir se o arquivo contém exatamente 1 inserção em `tenants`, 4 em `categories`, 13 em `products` e 4 em `delivery_zones`.
- Comparar IDs e quantidades com o banco e verificar se todas as colunas atuais de cada tabela estão presentes.
