import React, { useEffect, useState } from 'react';
import { View } from './Chrome';
import CategoryTile from './CategoryTile';
import PageScroll from './PageScroll';
import AppHeader from './AppHeader';
import { enginePathTo } from '../config/engineCatalog';
import { engineCatalogTree } from '../domain/categoryAdmin';
import { partAssets } from '../config/partAssets';

export default function EngineCatalog({ onSelect, onBack, embedded = false, node, registerBack, selectedId, overrides = [] }) {
  const tree = engineCatalogTree(overrides);
  const [path, setPath] = useState(() => enginePathTo(selectedId, tree) || []);
  const level = path[path.length - 1] || node;
  const back = () => {
    if (!path.length) return false;
    setPath(current => current.slice(0, -1));
    return true;
  };

  useEffect(() => registerBack?.(back), [registerBack, path]);
  const grid = <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 8 }}>
    {(level?.children || tree).map(row => <CategoryTile key={row.id} label={row.name} art={partAssets[row.id] ? row.id : undefined} omitIcon twoColumns
      onPress={() => row.children && !embedded ? setPath(current => [...current, row]) : onSelect(row)} />)}
  </View>;
  return embedded ? <>{grid}</> : <>
    {!node && <AppHeader title={level?.name || 'Motor și anexe'} onBack={() => { if (!back()) onBack?.(); }} />}
    <PageScroll header={false}>{grid}</PageScroll>
  </>;
}
