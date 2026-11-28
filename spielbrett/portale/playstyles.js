export function affinityGroups(realms, dimension) {
  return [...new Set(realms.flatMap(realm => dimension === 'playstyle'
    ? Object.keys(realm.playstyles) : [realm.affinities[dimension]]))];
}

export function matchesAffinity(realm, dimension, affinity) {
  return dimension === 'playstyle'
    ? Object.hasOwn(realm.playstyles, affinity)
    : realm.affinities[dimension] === affinity;
}

export function affinityPassage(realm, dimension, affinity) {
  if (dimension === 'opening') return undefined;
  return dimension === 'playstyle' ? realm.playstyles[affinity] : realm.profile[dimension];
}
