import { vehicleCompatibilityLabel, vehicleCompatibilityPairs } from '../domain/vehicleCompatibility';
import { Highlight, PartSearchMatches } from './PartSearchHighlight';
import { assemblyStatusLabels, assemblyStatuses } from '../domain/assembly';
import { yearLabel } from '../domain/years';
import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { Pressable, Text, View } from './Chrome';
import Icon from './Icon';
import { allPartPhotos, codesOf, fold, positionedDescription } from '../domain/inventory';
import { theme } from '../config/theme';

export function Info({ icon, children, color = theme.ink }) {
  if (children == null || children === '') return null;
  return <View style={styles.info}>
    <Icon name={icon} color={color} size={13} />
    <Text style={{ color, fontSize: 12, flexShrink: 1 }}>{children}</Text>
  </View>;
}

export function Status({ children, defect = false }) {
  return <View style={[styles.status, { backgroundColor: defect ? theme.dangerSurface : theme.successSurface }]}>
    <Icon name={defect ? 'trash' : 'check'} size={12} color={defect ? theme.danger : theme.success} />
    <Text style={{ color: defect ? theme.danger : theme.success, fontWeight: '800', fontSize: 11, flexShrink: 1 }}>{children}</Text>
  </View>;
}

export function Price({ children, label }) {
  if (!children) return null;
  return <View style={{ alignItems: 'flex-start' }}>
    {!!label && <Text style={styles.caption}>{label}</Text>}
    <Text style={styles.price}>{children}</Text>
  </View>;
}

export default function InventoryCard({ part, quantity, onOpen, photoAction, heading, side, footer, children, query = '', searchVisible = [] }) {
  const uri = allPartPhotos(part)[0];
  const title = part.partName || 'Piesă fără denumire';
  const car = [part.baraFata?.carMake || part.carMake, part.baraFata?.carModel || part.carModel].filter(Boolean).join(' ');
  const engine = [part.engine, part.engineCode].filter(Boolean).join(' · ');
  const compatible = Array.isArray(part.baraFata?.compatibleYears) ? yearLabel(part.baraFata.compatibleYears)
    : [part.baraFata?.compatibleFrom, part.baraFata?.compatibleTo].filter(Boolean).join(' – ');
  const years = compatible || part.year || part.baraFata?.year;
  const oemCodes = codesOf(part.baraFata?.oemCodes?.length ? part.baraFata.oemCodes : part.oemCodes?.length ? part.oemCodes : part.oemCode);
  const positions = positionedDescription(part);
  const statuses = assemblyStatusLabels(part);
  const shown = [...searchVisible, { label: 'Denumire piesă', value: title }, { label: 'Vehicul', value: car },
    { label: 'Motorizare', value: engine }, { label: 'An fabricație', value: String(years ?? '') },
    { label: 'Cod OEM', value: oemCodes }, { label: 'Marcă / model difuzor', value: part.speakerModel }, { label: 'Stare ansamblu', value: statuses }];
  const photo = <View style={styles.photo}>
    {uri ? <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} /> : <Icon name="box" size={27} color={theme.mutedInk} />}
  </View>;
  const body = <View style={styles.main}>
    <View style={styles.media}>
      {uri && photoAction ? <Pressable accessibilityRole="button" accessibilityLabel="Mărește fotografia"
        onPress={() => photoAction(uri)}>{photo}</Pressable> : photo}
      {quantity != null && <View style={styles.quantity}>
        <Icon name="box" size={12} color={theme.inverse} />
        <Text style={{ color: theme.inverse, fontWeight: '900', flexShrink: 1 }}>{quantity} BUC.</Text>
      </View>}
    </View>
    <View style={styles.details}>
      <View style={styles.titleRow}><Text style={styles.title}><Highlight value={title} query={query} /></Text>{heading}</View>
      <Info icon="car">{car && <Highlight value={car} query={query} />}</Info>
      <Info icon="engine">{engine && <Highlight value={engine} query={query} />}</Info>
      <Info icon="calendar">{years != null && <Highlight value={years} query={query} /> || ''}</Info>
      <Info icon="barcode">{oemCodes.length ? <>Cod OEM: {oemCodes.map((code, index) =>
        <React.Fragment key={index}>{index > 0 && ', '}<Highlight value={code} query={query} compact /></React.Fragment>)}</> : ''}</Info>
      <Info icon="check">{statuses.length ? statuses.map((status, index) => <React.Fragment key={status}>{index > 0 && ' / '}<Highlight value={status}
        query={assemblyStatuses.some(value => fold(value) === fold(query)) && fold(status) !== fold(query) ? '' : query} /></React.Fragment>) : ''}</Info>
      {positions ? <Info icon="pin"><Highlight value={positions} query={query} /></Info> : null}
      {part.subcategory === 'trager' && statuses.length > 0 && <Info icon="box">Trager {statuses.map(status => ({ Completă: 'complet', Incompletă: 'incomplet', Goală: 'gol' })[status]).join(' / ')}</Info>}
      {[...new Set(vehicleCompatibilityPairs(part).map(vehicleCompatibilityLabel).filter(Boolean))].map(pair =>
        <Info key={pair} icon="car"><Highlight value={pair} query={query} /></Info>)}
      {part.speakerModel && <Info icon="box">Marcă / model difuzor: <Highlight value={part.speakerModel} query={query} /></Info>}
      {!!query.trim() && <PartSearchMatches part={part} query={query} shown={shown} style={{ color: theme.mutedInk, fontSize: 12 }} />}
      {children}
    </View>
    {side && <View style={styles.side}>{side}</View>}
  </View>;
  return <View style={styles.card}>
    {onOpen ? <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={title}>{body}</Pressable> : body}
    {footer && <View style={styles.footer}>{footer}</View>}
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.surface, borderRadius: 16, padding: 8, gap: 6 },
  main: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  media: { width: '29%', minWidth: 65, maxWidth: 123, gap: 3 },
  photo: { aspectRatio: 1.34, borderRadius: 9, overflow: 'hidden', backgroundColor: theme.mutedSurface, alignItems: 'center', justifyContent: 'center' },
  quantity: { minHeight: 23, paddingHorizontal: 3, paddingVertical: 2, borderRadius: 6, backgroundColor: theme.black, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, minWidth: 0, gap: 3 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 },
  title: { color: theme.ink, fontWeight: '900', fontSize: 15, flexShrink: 1 },
  side: { borderLeftWidth: 1, borderColor: theme.border, paddingLeft: 6, width: '28%', alignSelf: 'stretch' },
  info: { flexDirection: 'row', gap: 4, alignItems: 'flex-start', maxWidth: '100%', flexShrink: 1 },
  footer: { paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth || 1, borderColor: theme.border, gap: 5 },
  status: { alignSelf: 'flex-start', borderRadius: 5, paddingVertical: 3, paddingHorizontal: 5, flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  caption: { fontWeight: '700', color: theme.ink, fontSize: 11 },
  price: { color: theme.ruby, fontWeight: '900', fontSize: 15 },
});
