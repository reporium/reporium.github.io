import { catalog } from './publication';
import { githubUrl, trendingPeriods, type Repository } from './catalog';
import { repositoryPath, repositorySegment, type Locale } from './i18n';
import { archive, savedVersionProps } from './archive';

type Identity = Pick<Repository, 'id' | 'owner' | 'name'>;
export type PendingRepository = Identity & Pick<Repository, 'managedFork'>;

const pathKey = ({ owner, name }: Identity) => `${owner}/${name}`.toLowerCase();
const current = catalog.repositories.map((repository) => ({ repository }));
const retained = archive.repositories.map((entry) => savedVersionProps(entry.versions[0]));
const routesById = new Map<string, Identity>();
const names = new Set<string>();

function addRoute(repository: Identity) {
  const key = pathKey(repository);
  if (routesById.has(repository.id) || names.has(key)) return false;
  routesById.set(repository.id, repository);
  names.add(key);
  return true;
}

const observedRoutes = [...current, ...retained]
  .filter(({ repository }) => addRoute(repository))
  .map((props) => ({ identity: props.repository, props }));

const forks = new Map(catalog.managedForks?.map(({ id, name, upstreamId }) => [upstreamId, { id, name }]));
const pendingRoutes = trendingPeriods.flatMap((period) => (catalog.trending?.[period]?.entries ?? []).flatMap(({ id, owner, name }) => {
  if (!owner || !name) return [];
  const identity: PendingRepository = { id, owner, name, managedFork: forks.get(id) };
  return addRoute(identity) ? [{ identity, props: { pending: identity } }] : [];
}));

export function repositoryDestination(locale: Locale, repository: Identity) {
  const route = routesById.get(repository.id);
  return route ? repositoryPath(locale, route.owner, route.name) : githubUrl(repository);
}

export function repositoryPaths() {
  return [...observedRoutes, ...pendingRoutes].map(({ identity, props }) => ({
    params: { owner: identity.owner, name: repositorySegment(identity.name) },
    props,
  }));
}
