# Sistema de Asistencia con Blockchain Privada

Monorepo para registro de entrada/salida usando **Solidity + Ganache** como base de datos on-chain, **The Graph** para consultas indexadas, **NestJS** como API y **Next.js** como interfaz.

## Requisitos

- Node.js 20+ (Hardhat recomienda LTS; evita Node 23 si es posible)
- pnpm
- Ganache en `http://127.0.0.1:7545` (verifica **Network ID** en la UI; comúnmente `1337` o `5777`)
- graph-node + Postgres + IPFS locales

## Estructura

```
apps/web          Next.js (kiosko + admin)
apps/api          NestJS (PIN off-chain, escritura on-chain, lectura Graph)
packages/contracts Hardhat + AttendanceRegistry.sol
subgraph          Indexación The Graph
```

## Configuración

1. Copia variables de entorno:

```bash
cp .env.example .env
```

2. Completa `.env` (no commitear):

| Variable | Descripción |
|----------|-------------|
| `GANACHE_MNEMONIC` | Mnemonic de tu workspace Ganache |
| `ORG_SALT` | Salt para hashear RUT → `idHash` |
| `JWT_SECRET` | Secreto JWT |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Login panel admin |
| `GRAPH_URL` | GraphQL del subgraph (ej. `http://127.0.0.1:8000/subgraphs/name/attendance`) |

NestJS deriva automáticamente:
- Cuenta HD `#0` → admin on-chain
- Cuenta HD `#1` → registrar (tx de check-in/out)

Opcional: `PRIVATE_KEY` de la cuenta `#1` en lugar del mnemonic.

3. Instala dependencias:

```bash
pnpm install
pnpm approve-builds
```

## Despliegue del contrato

```bash
pnpm contracts:compile
pnpm contracts:deploy
```

Guarda la dirección en `packages/contracts/deployments/ganache.json` y actualiza `CONTRACT_ADDRESS` en `.env` si lo necesitas.

Semilla de empleados de prueba:

```bash
pnpm --filter @attendance/contracts seed:ganache
```

## Subgraph (The Graph)

Asegúrate de que graph-node apunte al mismo RPC (`7545`) y **chain ID** que Ganache.

Si `graph create` falla con `ECONNRESET`, verifica que graph-node escuche en `GRAPH_ADMIN_URL` (default `8020`).

```bash
# Primera vez
pnpm --filter @attendance/subgraph create:local

pnpm subgraph:deploy
```

El script `prepare-manifest.js` inyecta la dirección del contrato y `startBlock` desde el deployment.

## Reset completo (Ganache reiniciado o The Graph desincronizado)

Cuando reinicias Ganache o graph-node deja de indexar (`Provider went backwards`), ejecuta:

```bash
pnpm reset
```

Esto hace automáticamente:
1. Limpia empleados off-chain (`store.json`)
2. Redeploy del contrato en Ganache
3. Actualiza `CONTRACT_ADDRESS` en `.env`
4. Resetea la base Postgres de graph-node (locale `C` requerido)
5. Reinicia graph-node y redespliega el subgraph

Variables Docker opcionales en `.env` (si tus contenedores tienen otros nombres):

```
GRAPH_NODE_CONTAINER=docker-graph-node-1
POSTGRES_CONTAINER=04-teslo-shop-postgres-db-1
SUBGRAPH_NAME=attendance
```

## Ejecutar aplicación

```bash
pnpm api:dev    # http://localhost:3001
pnpm web:dev    # http://localhost:3000
```

### Flujo

1. Admin → `/admin/login` → registrar empleados (RUT + PIN)
2. Kiosko → `/` → entrada/salida con RUT + PIN
3. Dashboard → personas dentro + registros del día (via The Graph)

## Ganache en servidor interno (PoC)

```bash
ganache --host 0.0.0.0 --port 7545 --database.dbPath /data/ganache \
  --wallet.totalAccounts 10 --chain.chainId 1337
```

- Backup del volumen `/data/ganache`
- RPC accesible solo en red interna
- Misma ABI; cambiar `RPC_URL` en producción

## Seguridad

- RUT on-chain solo como `keccak256(RUT + ORG_SALT)`
- PIN **nunca** on-chain (bcrypt en `apps/api/data/store.json`)
- Claves privadas solo en servidor API
- Rotar mnemonic/claves si se expusieron

## Scripts útiles

| Comando | Acción |
|---------|--------|
| `pnpm reset` | Reset completo: contrato + graph-node + subgraph |
| `pnpm contracts:test` | Tests Hardhat |
| `pnpm contracts:deploy` | Deploy a Ganache |
| `pnpm subgraph:deploy` | Deploy subgraph local |
| `pnpm api:dev` | API NestJS |
| `pnpm web:dev` | Frontend Next.js |
