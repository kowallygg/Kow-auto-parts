import { vehicleCompatibilityLabel } from './domain/vehicleCompatibility.js';
import { hayonTypes } from './config/hayon';
import EnsembleDetails from './components/EnsembleDetails';
import Icon from './components/Icon';
import { locations } from './components/LocationFields';
import { assemblyLocation, shelfLocation, shelfFields } from './domain/partLocation';
import { ensembleChildren, ensembleDescendants, ensembleState } from './domain/ensemble';
import { assemblyStatusLabels } from './domain/assembly';
import { bodyworkDetails, enabledLabels } from './domain/bodywork';
import { yearLabel } from './domain/years';
import PageScroll from './components/PageScroll';
import { useRouteBack } from './components/AppHeader';
import { Button, Text, TouchableOpacity, View } from './components/Chrome';
import { theme } from './config/theme';

import { PhotoGallery } from './components/PhotoManager';
import SaleModal from './components/SaleModal';
import ShareManager, { sendOnWhatsApp } from './components/ShareManager';
import { allPartPhotos, availableComponents, componentLabel, unitsOf } from './domain/inventory';
import React, { useState } from 'react';
import { Alert, Image, Modal, ScrollView, StyleSheet } from 'react-native';

const FIELD_LABELS = {
  partName: 'Denumire piesă',
  bodyworkType: 'Tip constructiv',
  carMake: 'Marcă auto',
  carModel: 'Model',
  engine: 'Motorizare',
  engineCode: 'Cod motor',
  compatibleEngineCodes: 'Coduri motor compatibile',
  displacementCc: 'Cilindree (cm³)', power: 'Putere', fuelType: 'Combustibil',
  year: 'An fabricație',
  oemCode: 'Cod OEM',
  producerCode: 'Cod producător',
  price: 'Preț',
  transmissionType: 'Tip transmisie',
  transmissionCode: 'Cod cutie',
  position: 'Poziție',
  axlePosition: 'Punte',
  color: 'Culoare',
  colorCode: 'Cod vopsea',
  wheelType: 'Tip roată',
  diameter: 'Diametru',
  rimWidth: 'Lățime jantă',
  offset: 'ET',
  pcd: 'PCD',
  tireSize: 'Dimensiune anvelopă',
  qrCode: 'Cod QR',
  condition: 'Stare piesă',
  verification: 'Verificare',
  defectDetails: 'Detalii defect',
  observations: 'Observații',
  location: 'Locație',
  locationType: 'Tip locație',
  shelf: 'Raft',
  column: 'Coloană',
  level: 'Nivel',
  locationDetails: 'Detalii locație',
  subcategoryName: 'Subcategorie',
  dateAdded: 'Data adăugării',
};

const BUMPER_LABELS = {
  type: 'Tip bară',
  carMake: 'Marcă auto',
  carModel: 'Model',
  year: 'An fabricație',
  color: 'Culoare',
  colorCode: 'Cod vopsea',
  bumperType: 'Tip bară',
  sensors: 'Senzori parcare',
  washers: 'Spălătoare faruri',
  fogLights: 'Proiectoare ceață',
  grilles: 'Grile',
  observations: 'Observații',
  extraFeatures: 'Dotări suplimentare',
};

function formatValue(value) {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  if (Array.isArray(value)) {
    return value
      .map(item => formatValue(item))
      .filter(Boolean)
      .join(', ');
  }

  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => {
        const formatted = formatValue(item);
        return formatted
          ? `${BUMPER_LABELS[key] || key}: ${formatted}`
          : '';
      })
      .filter(Boolean)
      .join('\n');
  }

  if (typeof value === 'boolean') {
    return value ? 'Da' : 'Nu';
  }

  return String(value);
}

function DetailRow({ label, value }) {
  const formatted = formatValue(value);

  if (!formatted) return null;

  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{formatted}</Text>
    </View>
  );
}

function BumperDetailRows({ data, showCompatibilityPairs }) {
  const bumperType = data.bumperType === 'Alt tip' ? data.customBumperType || data.bumperType : data.bumperType;
  return <>
    <DetailRow label="Tip bară" value={bumperType} />
    <DetailRow label="Generație" value={data.generation} />
    <DetailRow label="Compatibilitate" value={Array.isArray(data.compatibleYears) ? yearLabel(data.compatibleYears) : [data.compatibleFrom, data.compatibleTo].filter(Boolean).join(' – ')} />
    {showCompatibilityPairs && data.compatibilities?.map((item, index) => <DetailRow key={item.id || index}
      label="Compatibilitate vehicul" value={vehicleCompatibilityLabel(item)} />)}
    <DetailRow label="Observații bară" value={data.observations} />
  </>;
}

const cardHeading = { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 };
function DetailCardHeading({ title, badge, icon }) {
  return <View style={cardHeading}>
    <Text style={{ flex: 1, fontWeight: '800' }}>{title}</Text>
    {badge && <><Icon name={icon} size={19} /><Text style={{ fontWeight: '800', flexShrink: 1 }}>{badge}</Text></>}
  </View>;
}

export default function PartDetailsScreen({
  part,
  goBack,
  onSellPart,
  customerSales,
  onEdit,
  onDelete,
  lots = [],
  donorCars = [],
  formSchema = [], assemblyStock = [], parentAssembly, onOpenRelated, onDismantle,
}) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [saleModalVisible, setSaleModalVisible] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);

  useRouteBack(() => {
    if (selectedPhoto) setSelectedPhoto(null);
    else if (saleModalVisible || shareVisible) return true;
    else goBack();
    return true;
  });
  if (!part) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>
          Piesa nu a fost găsită.
        </Text>
      </View>
    );
  }

  const ensembleParts = part.ensemble ? ensembleDescendants(assemblyStock, part.id) : [];
  const sharePart = part.ensemble ? { ...part, units: undefined,
    photos: part.photos || [],
    ...(part.category === 'motor' ? { listingParts: ensembleParts } : {}),
    bodywork: { ...part.bodywork, components: ensembleParts.map(item => ({
      id: item.id, name: item.partName, ...(part.category === 'motor' ? { listingPart: item, quantity: item.quantity } : {}), codes: item.oemCodes || [], photos: allPartPhotos(item),
      offerPrice: item.price || '', offerCurrency: item.currency, details: [item.carMake, item.carModel, item.position].flat().filter(Boolean).join(' · '),
    })) } } : part;

  const stockQuantity = Math.max(
    0,
    Number.parseInt(part.quantity ?? 1, 10) || 0
  );

  const linkedCar = donorCars.find(
    car => String(car.id) === String(part.donorCarId)
  );

  const linkedLotId = part.lotId || linkedCar?.lotId;

  const linkedLot = lots.find(
    lot => String(lot.id) === String(linkedLotId)
  );

  const carName = linkedCar ? [linkedCar.brand, linkedCar.model].filter(Boolean).join(' ') : part.donorCarName || part.car;
  const lotName = linkedLot?.name || part.lotName || part.lot;
  const fromCar = !!(linkedCar || carName || part.donorCarId);
  const hasProvenance = !!(fromCar || lotName || linkedLotId);

  const gallery = allPartPhotos(part);

  const mainFields = [
    'partName',
    'bodyworkType',
    'carMake',
    'carModel',
    'engine',
    'engineCode',
    'compatibleEngineCodes', 'displacementCc', 'power', 'fuelType',
    'year',
    'oemCode',
    'producerCode',
    'transmissionType',
    'transmissionCode',
    'position',
    'axlePosition',
    'color',
    'colorCode',
    'wheelType',
    'diameter',
    'rimWidth',
    'offset',
    'pcd',
    'tireSize',
  ];

  const stockFields = [
    'price',
    'condition',
    'verification',
    'defectDetails',
    'observations',
  ];

  const childLocations = part.ensemble ? ensembleChildren(assemblyStock, part.id) : [];
  const commonLocation = childLocations.length ? assemblyLocation(part, childLocations) : part.location;
  const locationPart = childLocations.length ? childLocations[0] : part;
  const multipleLocations = commonLocation === 'Locații multiple';
  const locationType = multipleLocations ? commonLocation : locationPart.locationType || locations.find(([type]) => commonLocation === type || commonLocation?.startsWith(type + ' - '))?.[0];
  const locationDetails = multipleLocations ? '' : locationPart.locationDetails ||
    (commonLocation && locationType && commonLocation.startsWith(locationType + ' - ')
      ? commonLocation.slice(locationType.length + 3) : commonLocation === locationType ? '' : commonLocation);
  const locationIcon = locations.find(([type]) => type === locationType)?.[1] || 'map-pin';

  const otherFields = [
    'qrCode',
    'subcategoryName',
    'dateAdded',
  ];

  return (
    <View style={styles.container}>


      <PageScroll contentContainerStyle={styles.content}>
        {part.returns?.map(record => <View key={record.saleId} style={{ backgroundColor: theme.dangerSurface, borderRadius: 16, padding: 10 }}>
          <Text style={{ color: theme.danger, fontWeight: '800' }}>PIESĂ RETURNATĂ</Text>
          <Text>{record.date.slice(0, 10)} · {record.reason}</Text>
        </View>)}
        {!!gallery[0] && <TouchableOpacity onPress={() => setSelectedPhoto(gallery[0])}><Image source={{uri:gallery[0]}} style={{width:"100%",height:220,borderRadius:12,marginBottom:12}} resizeMode="cover" /></TouchableOpacity>}
        {parentAssembly && <Button title={`Ansamblu: ${parentAssembly.partName} · QR ${parentAssembly.qrCode || '—'}`}
          onPress={() => onOpenRelated(parentAssembly)} />}
        <Text style={styles.headerTitle}>{part.partName}</Text>
        <Text style={styles.sectionTitle}>{part.price} · {stockQuantity} buc.</Text>
        <Text style={styles.subTitle}>QR: {part.qrCode || (part.assemblyParentId ? '—' : part.id)}</Text>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Datele piesei</Text>

          {mainFields.filter(key => part.category !== 'motor' || !['color', 'colorCode'].includes(key) &&
            (!['motor_complet', 'motor_gol'].includes(part.subcategory) || !['oemCode', 'producerCode'].includes(key))).map(key => (
            <DetailRow
              key={key}
              label={FIELD_LABELS[key] || key}
              value={key === 'color' ? part.color || part.baraFata?.color : part[key]}
            />
          ))}

          {Object.entries(part.customFields || {}).map(([id, value]) => <DetailRow key={id}
            label={formSchema.find(field => field.id === id)?.label || 'Rubrică istorică'}
            value={typeof value === 'boolean' ? value ? 'Da' : 'Nu' : value} />)}
          <DetailRow label="KM" value={part.km} />
          <DetailRow label="Tip Portbagaj / Hayon"  value={hayonTypes[part.hayonType]?.name} />
          {!!part.compatibility && <DetailRow label="Compatibilitate" value={Array.isArray(part.compatibility.years) ? yearLabel(part.compatibility.years) : [part.compatibility.from, part.compatibility.to].filter(Boolean).join(' – ')} />}
          {!part.ensemble && <DetailRow label="Stare ansamblu" value={assemblyStatusLabels(part)} />}
          {bodyworkDetails(part.compatibilities?.length ? { ...part.bodywork, compatibilities: [] } : part.bodywork)
            .map(([label, value], index) => <DetailRow key={index} label={label} value={value} />)}
          <DetailRow label="Marcă / model difuzor" value={part.speakerModel} />
          <DetailRow label="Compatibil și cu" value={part.positionCompatibility} />
          <DetailRow label="Caracteristici" value={enabledLabels(part.accessoryAttributes)} />
          {part.compatibilities?.map((item, index) => <DetailRow key={item.id || index}
            label="Compatibilitate vehicul" value={vehicleCompatibilityLabel(item)} />)}
          {part.category === 'caroserie' && part.baraFata ? (
            <>
              <Text style={styles.subTitle}>Detalii bară față</Text>
              <BumperDetailRows data={part.baraFata} showCompatibilityPairs={!part.compatibilities?.length} />
            </>
          ) : null}
        </View>

        {(part.units ? unitsOf(part) : [{ id: part.id, components: availableComponents(part) }]).map(unit => unit.components.length > 0 && (
          <View key={unit.id} style={styles.section}>
            <Text style={styles.sectionTitle}>{unit.label ? `Dotări · ${unit.label}` : 'Dotări'}</Text>
            {unit.components.map((item, index) => <View key={item.id} style={{ marginBottom: 8 }}>
              <Text style={styles.subTitle}>{index + 1}. {componentLabel(item)}</Text>
              <DetailRow label="Cod" value={item.codes} />
              <DetailRow label="Marcă / model difuzor" value={part.speakerModel} />
          <DetailRow label="Compatibil și cu" value={part.positionCompatibility} />
          <DetailRow label="Caracteristici" value={enabledLabels(item.attributes)} />
              <DetailRow label="Compatibil și cu" value={item.positionCompatibility} />
              <DetailRow label="Detalii" value={item.details} />
              <DetailRow label="Marcă / model difuzor" value={item.speakerModel} />
              <PhotoGallery photos={item.photos} onPress={setSelectedPhoto} />
            </View>)}
          </View>
        ))}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stoc și stare</Text>

          <DetailRow
            label="Cantitate în stoc"
            value={`${part.quantity ?? 1} buc.`}
          />

          {stockFields.map(key => (
            <DetailRow
              key={key}
              label={FIELD_LABELS[key] || key}
              value={part[key]}
            />
          ))}
        </View>

        {(locationType || locationDetails) && <View style={styles.section}>
          <DetailCardHeading title="Locația piesei" badge={locationType} icon={locationIcon} />
          {shelfLocation(locationType) ? <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            {shelfFields.map(([key, label]) => <View key={key} style={{ borderColor: theme.border,
              borderWidth: 1, borderRadius: 8, padding: 6, flex: 1 }}>
              <Text style={{ color: theme.mutedInk, fontSize: 12 }}>{label}</Text>
              <Text style={{ color: theme.ink, fontSize: 18, fontWeight: '700' }}>{locationPart[key] || locationDetails?.match(new RegExp(`(?:^|, )${label}: ([^,]+)`, 'i'))?.[1] || '—'}</Text>
            </View>)}
          </View> : !!locationDetails && <Text style={{ marginTop: 5 }}>{locationDetails}</Text>}
        </View>}

        {hasProvenance && <View style={styles.section}>
          <DetailCardHeading title="Proveniență" badge={fromCar ? 'Mașină' : 'Lot'} icon={fromCar ? 'car-front' : 'layers'} />
          <Text style={{ marginTop: 5 }}>{(fromCar ? carName : lotName) || (fromCar ? 'Mașină nespecificată' : 'Lot nespecificat')}</Text>
          {fromCar && !!lotName && <DetailRow label="Lot" value={lotName} />}
          <DetailRow label="An mașină donatoare" value={linkedCar?.year} />
          <DetailRow label="Cod motor donatoare" value={linkedCar?.engineCode} />
        </View>}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alte informații</Text>

          {otherFields.map(key => (
            <DetailRow
              key={key}
              label={FIELD_LABELS[key] || key}
              value={part[key]}
            />
          ))}
        </View>

        <View style={styles.photosSection}>
          <Text style={styles.sectionTitle}>
            Fotografii ({gallery.length})
          </Text>

          {gallery.length === 0 ? (
            <Text style={styles.noPhotos}>
              Nu există fotografii pentru această piesă.
            </Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>{gallery.map((uri, index) => (
              <TouchableOpacity
                key={`${uri}-${index}`}
                activeOpacity={0.9}
                onPress={() => setSelectedPhoto(uri)}
              >
                <Image
                  source={{ uri }}
                  style={styles.detailPhoto}
                  resizeMode="cover"
                />
                <Text style={styles.photoHint}>
                  Fotografia {index + 1} · Apasă pentru mărire
                </Text>
              </TouchableOpacity>
            ))}</ScrollView>
          )}
        </View>

        {part.ensemble && <EnsembleDetails part={part} stock={assemblyStock} sales={customerSales}
          onOpen={onOpenRelated} onDismantle={onDismantle} onEdit={onEdit}
          onShare={() => setShareVisible(true)} onSell={() => setSaleModalVisible(true)} />}
        {!part.ensemble && <>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <Button title="Trimite pe WhatsApp" color={theme.success} onPress={() => sendOnWhatsApp(sharePart, linkedCar)} />
          {availableComponents(part).length > 0 && <Button title="Trimite doar accesoriu" color={theme.success} onPress={() => setShareVisible(true)} />}
          <Button title="Editează" color={theme.anthracite} onPress={onEdit} />
        </View>
        <TouchableOpacity
          style={styles.sellButton}
          onPress={() => setSaleModalVisible(true)}
          disabled={stockQuantity < 1}
        >
          <Text style={styles.sellButtonText}>
            {stockQuantity > 0 ? 'Vinde piesa' : 'Stoc epuizat'}
          </Text>
        </TouchableOpacity>
        </>}
        {!part.ensemble && !part.assemblyParentId && !part.componentSource && <TouchableOpacity accessibilityRole="button" onPress={() => Alert.alert('Mută piesa în coș?', part.partName, [
          { text: 'Anulează', style: 'cancel' }, { text: 'Mută în coș', style: 'destructive', onPress: onDelete },
        ])}>
          <Text style={{ color: '#b91c1c', marginTop: 16 }}>Mută în coș</Text>
        </TouchableOpacity>}
      </PageScroll>

      <Modal
        visible={!!selectedPhoto}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.closeModal}
            onPress={() => setSelectedPhoto(null)}
          >
            <Text style={styles.closeModalText}>✕ Închide</Text>
          </TouchableOpacity>

          {selectedPhoto ? (
            <Image
              source={{ uri: selectedPhoto }}
              style={styles.fullPhoto}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>

      {saleModalVisible && <SaleModal part={part} assemblyParts={ensembleParts} customerSales={customerSales} onSell={onSellPart} onClose={() => setSaleModalVisible(false)} />}
      {shareVisible && <ShareManager ensemble={part.ensemble} incomplete={part.ensemble && ensembleState(assemblyStock, part).incomplete} part={sharePart} donor={linkedCar} onClose={() => setShareVisible(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    minHeight: 60,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  backButton: {
    width: 64,
  },
  backText: {
    color: theme.link,
    fontSize: 15,
    fontWeight: '700',
  },
  headerTitle: {
    color: theme.text,
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    padding: 14,
    paddingBottom: 40,
  },
  section: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },
  sectionTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  subTitle: {
    color: theme.link,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 6,
  },
  detailRow: {
    flexWrap: 'wrap',
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  detailLabel: {
    color: theme.muted,
    fontSize: 12,
    flex: 1,
  },
  detailValue: {
    color: theme.text,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
    lineHeight: 20,
  },
  photosSection: {
    marginTop: 4,
  },
  detailPhoto: {
    width: 240,
    height: 180,
    marginRight: 10,
    borderRadius: 10,
    backgroundColor: theme.surface,
    marginTop: 10,
  },
  photoHint: {
    color: theme.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 12,
  },
  noPhotos: {
    color: theme.muted,
    fontSize: 13,
  },
  emptyText: {
    color: theme.text,
    padding: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.96)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeModal: {
    position: 'absolute',
    top: 45,
    right: 18,
    zIndex: 2,
    padding: 12,
  },
  closeModalText: {
    color: theme.inverse,
    fontSize: 16,
    fontWeight: '700',
  },
  fullPhoto: {
    width: '100%',
    height: '85%',
  },
  sellButton: {
    backgroundColor: theme.ruby,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  sellButtonText: {
    color: theme.inverse,
    fontSize: 16,
    fontWeight: '800',
  },
});
